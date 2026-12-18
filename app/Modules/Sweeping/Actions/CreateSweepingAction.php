<?php

declare(strict_types=1);

namespace App\Modules\Sweeping\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Sweeping\Enums\SweepingStatus;
use App\Modules\Sweeping\Exceptions\SweepingException;
use App\Modules\Sweeping\Models\Sweeping;
use App\Modules\Sweeping\Models\SweepingItem;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class CreateSweepingAction
{
    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    /**
     * @param  list<string>  $woIds
     */
    public function execute(array $woIds, ?string $vendorSignature, User $actor): Sweeping
    {
        return DB::transaction(function () use ($woIds, $vendorSignature, $actor): Sweeping {
            $wos = DB::table('work_orders')->whereIn('id', $woIds)->get();
            if ($wos->isEmpty()) {
                abort(422, 'Pilih minimal 1 Work Order.');
            }

            $vendors = $wos->pluck('vendor')->unique()->values();
            if ($vendors->count() > 1) {
                throw SweepingException::vendorMismatch();
            }

            $first = $wos->first();
            $year = now()->format('Y');
            $seq = Sweeping::query()->lockForUpdate()->get(['id'])->count() + 1;
            $id = sprintf('SWP-%s-%04d', $year, $seq);
            $nomor = sprintf('%04d.SWP/UP3-BTS/%s', $seq, $year);
            while (Sweeping::query()->where('id', $id)->exists()) {
                $seq++;
                $id = sprintf('SWP-%s-%04d', $year, $seq);
                $nomor = sprintf('%04d.SWP/UP3-BTS/%s', $seq, $year);
            }

            $sweeping = Sweeping::query()->create([
                'id' => $id,
                'nomor_sweeping' => $nomor,
                'nama_pekerjaan' => $wos->pluck('customer_name')->unique()->implode(' + '),
                'no_spk' => (string) ($first->spk_number ?? '-'),
                'tanggal' => now()->format('d M Y'),
                'lokasi' => (string) ($first->ulp ?? $first->location ?? 'UP3 Banten Selatan'),
                'pelaksana' => (string) $first->vendor,
                'status' => SweepingStatus::DRAFT->value,
                'created_at_label' => now()->format('d M Y H:i'),
                'ttd_vendor_name' => $actor->name,
                'ttd_vendor_signature' => $vendorSignature,
                'wo_ids' => array_values($woIds),
            ]);

            $idx = 0;
            foreach ($wos as $wo) {
                $materials = DB::table('wo_materials')->where('wo_id', $wo->id)->orderBy('idx')->get();
                foreach ($materials as $m) {
                    SweepingItem::query()->create([
                        'sweeping_id' => $id,
                        'id' => 'si-'.Str::lower(Str::random(8)),
                        'idx' => $idx++,
                        'kode' => $m->kode,
                        'material' => (string) $m->material,
                        'vol_pengambilan' => (float) ($m->qty_taken ?? 0),
                        'sat_pengambilan' => (string) $m->unit,
                        'no_tug9' => $wo->gi_number,
                        'sj_number' => $wo->surat_jalan_number,
                        'vol_terpasang' => (float) ($m->qty_installed ?? 0),
                        'sat_terpasang' => (string) $m->unit,
                        'vol_dikembalikan' => (float) ($m->qty_returned_accepted ?? $m->qty_returned ?? 0),
                        'sat_dikembalikan' => (string) $m->unit,
                        'no_tug10' => $wo->retur_gi_number ?? $wo->slip_retur_number,
                    ]);
                }
            }

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'Sweeping',
                activity: "Membuat dokumen Sweeping {$nomor} untuk ".count($woIds).' WO',
                object: $id,
                source: 'Sweeping Material',
            );

            return $sweeping;
        });
    }
}
