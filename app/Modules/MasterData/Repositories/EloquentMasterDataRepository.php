<?php

declare(strict_types=1);

namespace App\Modules\MasterData\Repositories;

use App\Modules\MasterData\Contracts\MasterDataReader;
use App\Modules\MasterData\Contracts\MasterDataWriter;
use App\Modules\MasterData\Exceptions\MasterDataException;
use App\Modules\MasterData\Models\ConstructionRule;
use App\Modules\MasterData\Models\Contract;
use App\Modules\MasterData\Models\MaterialContract;
use App\Modules\MasterData\Models\Penyulang;
use App\Modules\MasterData\Models\Supervisor;
use App\Modules\MasterData\Models\Ulp;
use App\Modules\MasterData\Models\Vendor;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class EloquentMasterDataRepository implements MasterDataReader, MasterDataWriter
{
    public function getOverviewPayload(): array
    {
        return [
            'contracts' => Contract::query()->orderBy('spk_number')->get()->toArray(),
            'vendors' => Vendor::query()->orderBy('name')->get()->toArray(),
            'supervisors' => Supervisor::query()->orderBy('category')->orderBy('name')->get()->toArray(),
            'ulps' => Ulp::query()->orderBy('code')->get()->toArray(),
            'penyulangs' => Penyulang::query()->orderBy('ulp')->orderBy('name')->get()->toArray(),
            'materialContracts' => MaterialContract::query()->with('items')->orderBy('nomor_spk')->get()->toArray(),
            'khsOverrides' => DB::table('khs_catalog_overrides')
                ->where('is_active', true)
                ->orderBy('paket')
                ->orderBy('section')
                ->orderBy('kode')
                ->get()
                ->map(static fn (object $row): array => (array) $row)
                ->values()
                ->all(),
            'constructionRules' => ConstructionRule::query()->orderBy('network')->get()->toArray(),
        ];
    }

    public function countActiveWorkOrdersForContract(string $contractId): int
    {
        return DB::table('work_orders')
            ->where('contract_id', $contractId)
            ->whereNotIn('status', ['Selesai', 'Dibatalkan'])
            ->count();
    }

    public function createContract(array $attributes): string
    {
        $id = 'c-'.Str::lower(Str::random(8));
        $vendor = Vendor::query()->find($attributes['vendor_id']);
        $totalPagu = (float) ($attributes['total_pagu'] ?? $attributes['nilai_kontrak'] ?? 0);

        Contract::query()->create([
            'id' => $id,
            'spk_number' => (string) $attributes['spk_number'],
            'title' => (string) $attributes['title'],
            'vendor_id' => (string) $attributes['vendor_id'],
            'vendor_name' => $vendor?->name ?? (string) ($attributes['vendor_name'] ?? '-'),
            'jenis_pekerjaan' => (string) $attributes['jenis_pekerjaan'],
            'tipe_pengadaan' => (string) $attributes['tipe_pengadaan'],
            'nilai_kontrak' => $totalPagu,
            'total_pagu' => $totalPagu,
            'used_pagu' => 0,
            'sisa_pagu' => $totalPagu,
            'valid_from' => (string) $attributes['valid_from'],
            'valid_to' => (string) $attributes['valid_to'],
            'supervisor_name' => $attributes['supervisor_name'] ?? null,
            'status' => (string) ($attributes['status'] ?? 'AKTIF'),
            'created_at_label' => now()->format('Y-m-d'),
            'paket_type' => $attributes['paket_type'] ?? null,
        ]);

        return $id;
    }

    public function deleteContract(string $contractId): void
    {
        $contract = Contract::query()->find($contractId);
        if ($contract === null) {
            throw MasterDataException::entityNotFound('Kontrak', $contractId);
        }

        $contract->delete();
    }

    public function createSupervisor(array $attributes): string
    {
        $id = 'sup-'.Str::lower(Str::random(8));

        Supervisor::query()->create([
            'id' => $id,
            'name' => (string) $attributes['name'],
            'role' => (string) $attributes['role'],
            'category' => (string) $attributes['category'],
            'unit' => (string) $attributes['unit'],
            'nip' => $attributes['nip'] ?? null,
            'phone' => $attributes['phone'] ?? null,
            'status' => (string) ($attributes['status'] ?? 'AKTIF'),
        ]);

        return $id;
    }

    public function createUlp(array $attributes): string
    {
        $id = 'ulp-'.Str::lower(Str::random(8));

        Ulp::query()->create([
            'id' => $id,
            'code' => $attributes['code'] ?? null,
            'name' => (string) $attributes['name'],
            'address' => $attributes['address'] ?? null,
            'manager' => $attributes['manager'] ?? null,
            'status' => (string) ($attributes['status'] ?? 'AKTIF'),
        ]);

        return $id;
    }

    public function createPenyulang(array $attributes): string
    {
        $id = 'pyl-'.Str::lower(Str::random(8));

        Penyulang::query()->create([
            'id' => $id,
            'kode' => $attributes['kode'] ?? null,
            'name' => (string) $attributes['name'],
            'gardu_induk' => $attributes['gardu_induk'] ?? null,
            'ulp' => $attributes['ulp'] ?? null,
            'status' => (string) ($attributes['status'] ?? 'AKTIF'),
        ]);

        return $id;
    }
}
