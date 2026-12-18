<?php

declare(strict_types=1);

namespace App\Modules\WorkOrder\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Survey\Models\Survey;
use App\Modules\Survey\Services\RabCalculatorRegistry;
use App\Modules\WorkOrder\Contracts\WorkOrderNumberGenerator;
use App\Modules\WorkOrder\Enums\WorkOrderApprovalStatus;
use App\Modules\WorkOrder\Exceptions\WorkOrderException;
use App\Modules\WorkOrder\Models\WoJasa;
use App\Modules\WorkOrder\Models\WoMaterial;
use App\Modules\WorkOrder\Models\WorkOrder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

final class IssueWorkOrderAction
{
    public function __construct(
        private readonly WorkOrderNumberGenerator $numberGenerator,
        private readonly RabCalculatorRegistry $rabCalculator,
        private readonly AuditRecorder $audit,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function execute(array $data, User $actor): WorkOrder
    {
        return DB::transaction(function () use ($data, $actor): WorkOrder {
            $daftung = DB::table('daftungs')->where('id', (string) $data['daftung_id'])->lockForUpdate()->first();
            $contract = DB::table('contracts')->where('id', (string) $data['contract_id'])->lockForUpdate()->first();

            if ($contract === null || strtoupper((string) $contract->status) !== 'AKTIF') {
                throw WorkOrderException::contractUnavailable((string) $data['contract_id']);
            }

            $category = (string) $data['category'];
            $numbers = $this->numberGenerator->nextForCategory($category);

            $wo = WorkOrder::query()->create([
                'id' => $numbers['id'],
                'no_work_order' => $numbers['no_work_order'],
                'customer_name' => (string) ($daftung?->customer_name ?? $data['customer_name'] ?? 'Pelanggan PLN'),
                'idpel' => (string) ($daftung?->idpel ?? ''),
                'category' => $category,
                'vendor' => (string) $contract->vendor_name,
                'supervisor' => (string) ($data['supervisor1'] ?? $contract->supervisor_name ?? '-'),
                'supervisor1' => $data['supervisor1'] ?? $contract->supervisor_name,
                'supervisor2' => $data['supervisor2'] ?? null,
                'contract_id' => (string) $contract->id,
                'spk_number' => (string) $contract->spk_number,
                'valid_from' => (string) $contract->valid_from,
                'valid_to' => (string) $contract->valid_to,
                'progress' => 0,
                'progress_material' => 0,
                'progress_jasa' => 0,
                'status' => 'Menunggu Persetujuan',
                'approval_status' => WorkOrderApprovalStatus::PENDING->value,
                'reservation_status' => 'Belum Reservasi',
                'daya' => $daftung?->daya,
                'tarif' => $daftung?->tarif,
                'ulp' => $daftung?->ulp,
                'location' => $daftung?->location,
                'daftung_id' => $daftung?->id,
                'survey_id' => $daftung?->survey_id,
                'applied_at' => now()->format('d M Y H:i'),
                'submitted_to_asman_at' => now()->format('d M Y H:i'),
                'creator_name' => trim((string) ($data['creator_name'] ?? '')) !== '' ? trim((string) $data['creator_name']) : $actor->name,
                'creator_role' => trim((string) ($data['creator_role'] ?? '')) !== '' ? trim((string) $data['creator_role']) : $actor->role,
                'creator_signature' => $data['creator_signature'] ?? null,
                'narahubung' => $data['narahubung'] ?? null,
                'phone' => $data['phone'] ?? null,
                'catatan' => $data['catatan'] ?? null,
            ]);

            $rabTotal = 0.0;
            if ($daftung?->survey_id) {
                $survey = Survey::query()->with('poles')->find((string) $daftung->survey_id);
                if ($survey !== null) {
                    $rab = $this->rabCalculator->calculateForPackage($survey, $category);
                    $rabTotal = (float) ($rab['total'] ?? 0);

                    foreach ($rab['materials'] ?? [] as $idx => $mat) {
                        WoMaterial::query()->create([
                            'wo_id' => $wo->id,
                            'idx' => $idx,
                            'kode' => $mat['kode'] ?? null,
                            'material' => (string) $mat['material'],
                            'qty_reksis' => (float) $mat['qty'],
                            'qty_allocated' => 0,
                            'unit' => (string) $mat['unit'],
                            'harga_satuan' => (float) $mat['harga_satuan'],
                            'kategori' => $category,
                        ]);
                    }

                    foreach ($rab['jasa'] ?? [] as $idx => $jasa) {
                        WoJasa::query()->create([
                            'wo_id' => $wo->id,
                            'idx' => $idx,
                            'kode' => $jasa['kode'] ?? null,
                            'deskripsi' => (string) $jasa['deskripsi'],
                            'qty_target' => (float) $jasa['qty'],
                            'qty_realisasi' => 0,
                            'unit' => (string) $jasa['unit'],
                            'harga_satuan' => (float) $jasa['harga_satuan'],
                        ]);
                    }
                }
            }

            if ($daftung !== null) {
                DB::table('daftungs')->where('id', $daftung->id)->update([
                    'wo_issued' => 'Terbit',
                    'updated_at' => now(),
                ]);
            }

            if ($rabTotal > 0) {
                $newUsed = (float) $contract->used_pagu + $rabTotal;
                $newSisa = max(0.0, (float) $contract->total_pagu - $newUsed);
                DB::table('contracts')->where('id', $contract->id)->update([
                    'used_pagu' => $newUsed,
                    'sisa_pagu' => $newSisa,
                    'updated_at' => now(),
                ]);
            }

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'WorkOrder',
                activity: "Menerbitkan {$wo->no_work_order} ({$category}) untuk {$wo->customer_name}",
                object: $wo->id,
                source: 'Work Order',
            );

            Log::channel('workorder')->info('Work order issued', [
                'module' => 'WorkOrder',
                'action' => 'issue_wo',
                'wo_id' => $wo->id,
                'no_work_order' => $wo->no_work_order,
                'user_id' => $actor->id,
            ]);

            return $wo;
        });
    }
}
