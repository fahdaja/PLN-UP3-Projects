<?php

declare(strict_types=1);

namespace App\Modules\MasterData\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\MasterData\Actions\CreateContractAction;
use App\Modules\MasterData\Actions\CreateSupervisorAction;
use App\Modules\MasterData\Actions\DeleteContractAction;
use App\Modules\MasterData\Contracts\MasterDataReader;
use App\Modules\MasterData\Exceptions\MasterDataException;
use App\Modules\MasterData\Http\Requests\StoreContractRequest;
use App\Modules\MasterData\Http\Requests\StoreSupervisorRequest;
use App\Modules\MasterData\Models\ConstructionRule;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

final class MasterDataController extends Controller
{
    public function index(MasterDataReader $reader): Response
    {
        return Inertia::render('Modules/MasterData/Pages/Index', [
            'master' => $reader->getOverviewPayload(),
        ]);
    }

    public function storeContract(StoreContractRequest $request, CreateContractAction $action): RedirectResponse
    {
        $action->execute($request->validated(), (string) $request->user()?->id);

        return back()->with('success', 'Kontrak KHS berhasil ditambahkan.');
    }

    public function destroyContract(Request $request, string $contractId, DeleteContractAction $action): RedirectResponse
    {
        try {
            $action->execute($contractId, (string) $request->user()?->id);

            return back()->with('success', 'Kontrak KHS berhasil dihapus.');
        } catch (MasterDataException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function storeSupervisor(StoreSupervisorRequest $request, CreateSupervisorAction $action): RedirectResponse
    {
        $action->execute($request->validated(), (string) $request->user()?->id);

        return back()->with('success', 'Data Pengawas berhasil ditambahkan.');
    }

    public function upsertKhsTariff(Request $request, AuditRecorder $audit): RedirectResponse
    {
        $validated = $request->validate([
            'id' => ['nullable', 'string', 'max:100'],
            'paket' => ['required', 'string', 'max:40'],
            'section' => ['required', 'string', 'max:100'],
            'kode' => ['required', 'string', 'max:64'],
            'desc' => ['required', 'string', 'max:500'],
            'sat' => ['required', 'string', 'max:40'],
            'harga_satuan' => ['required', 'numeric', 'min:0'],
            'tahun_berlaku' => ['nullable', 'string', 'max:20'],
            'keterangan' => ['nullable', 'string', 'max:300'],
        ]);

        $id = ! empty($validated['id']) ? (string) $validated['id'] : 'khs-'.Str::lower(Str::random(10));
        $now = now();

        DB::table('khs_catalog_overrides')->updateOrInsert(
            ['id' => $id],
            [
                'paket' => (string) $validated['paket'],
                'section' => (string) $validated['section'],
                'sub_section' => '',
                'no' => '',
                'kode' => (string) $validated['kode'],
                'desc' => (string) $validated['desc'],
                'sat' => (string) $validated['sat'],
                'harga_satuan' => (float) $validated['harga_satuan'],
                'keterangan' => (string) ($validated['keterangan'] ?? ''),
                'tahun_berlaku' => $validated['tahun_berlaku'] ?? now()->format('Y'),
                'is_custom' => true,
                'is_active' => true,
                'updated_by' => (string) $request->user()?->name,
                'updated_at_label' => $now->format('d M Y H:i'),
                'updated_at' => $now,
                'created_at' => $now,
            ]
        );

        $audit->record(
            user: (string) $request->user()?->name,
            role: $request->user()?->role,
            module: 'MasterData',
            activity: "Menyimpan tarif KHS [{$validated['kode']}] {$validated['desc']} (Rp ".number_format((float) $validated['harga_satuan'], 0, ',', '.').')',
            object: $id,
            source: 'Master Harga Satuan KHS',
        );

        return back()->with('success', "Tarif KHS {$validated['kode']} berhasil disimpan.");
    }

    public function destroyKhsTariff(Request $request, string $khsId, AuditRecorder $audit): RedirectResponse
    {
        DB::table('khs_catalog_overrides')->where('id', $khsId)->delete();
        $audit->record((string) $request->user()?->name, $request->user()?->role, 'MasterData', "Menghapus tarif KHS {$khsId}", $khsId, 'Master Data');

        return back()->with('success', 'Tarif KHS berhasil dihapus.');
    }

    public function storeVendor(Request $request, AuditRecorder $audit): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:200'],
            'director' => ['required', 'string', 'max:150'],
            'address' => ['nullable', 'string', 'max:400'],
            'phone' => ['required', 'string', 'max:50'],
            'email' => ['required', 'email', 'max:150'],
            'jenis_pekerjaan' => ['nullable', 'array'],
            'valid_from' => ['nullable', 'string', 'max:40'],
            'valid_to' => ['nullable', 'string', 'max:40'],
        ]);

        $id = 'v-'.Str::lower(Str::random(8));
        $now = now();
        DB::table('vendors')->insert([
            'id' => $id,
            'name' => (string) $validated['name'],
            'director' => (string) $validated['director'],
            'address' => (string) ($validated['address'] ?? 'UP3 Banten Selatan'),
            'phone' => (string) $validated['phone'],
            'email' => (string) $validated['email'],
            'jenis_pekerjaan' => json_encode($validated['jenis_pekerjaan'] ?? ['Paket 1']),
            'valid_from' => (string) ($validated['valid_from'] ?? '01 Jan 2026'),
            'valid_to' => (string) ($validated['valid_to'] ?? '31 Des 2026'),
            'status' => 'AKTIF',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $audit->record((string) $request->user()?->name, $request->user()?->role, 'MasterData', "Menambah Mitra Vendor {$validated['name']}", $id, 'Master Data');

        return back()->with('success', "Mitra Vendor {$validated['name']} berhasil ditambahkan.");
    }

    public function destroyVendor(Request $request, string $vendorId, AuditRecorder $audit): RedirectResponse
    {
        DB::table('vendors')->where('id', $vendorId)->delete();
        $audit->record((string) $request->user()?->name, $request->user()?->role, 'MasterData', "Menghapus Mitra Vendor {$vendorId}", $vendorId, 'Master Data');

        return back()->with('success', 'Mitra Vendor berhasil dihapus.');
    }

    public function destroySupervisor(Request $request, string $supervisorId, AuditRecorder $audit): RedirectResponse
    {
        DB::table('supervisors')->where('id', $supervisorId)->delete();
        $audit->record((string) $request->user()?->name, $request->user()?->role, 'MasterData', "Menghapus Pengawas {$supervisorId}", $supervisorId, 'Master Data');

        return back()->with('success', 'Data Pengawas berhasil dihapus.');
    }

    public function storeUlp(Request $request, AuditRecorder $audit): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:30'],
            'name' => ['required', 'string', 'max:150'],
            'address' => ['nullable', 'string', 'max:300'],
            'manager' => ['nullable', 'string', 'max:150'],
        ]);

        $id = 'ulp-'.Str::lower(Str::random(8));
        $now = now();
        DB::table('ulps')->insert([
            'id' => $id,
            'code' => (string) $validated['code'],
            'name' => (string) $validated['name'],
            'address' => $validated['address'] ?? null,
            'manager' => $validated['manager'] ?? null,
            'status' => 'AKTIF',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $audit->record((string) $request->user()?->name, $request->user()?->role, 'MasterData', "Menambah ULP {$validated['name']}", $id, 'Master Data');

        return back()->with('success', "ULP {$validated['name']} berhasil ditambahkan.");
    }

    public function destroyUlp(Request $request, string $ulpId, AuditRecorder $audit): RedirectResponse
    {
        DB::table('ulps')->where('id', $ulpId)->delete();
        $audit->record((string) $request->user()?->name, $request->user()?->role, 'MasterData', "Menghapus ULP {$ulpId}", $ulpId, 'Master Data');

        return back()->with('success', 'Data ULP berhasil dihapus.');
    }

    public function storePenyulang(Request $request, AuditRecorder $audit): RedirectResponse
    {
        $validated = $request->validate([
            'kode' => ['required', 'string', 'max:64'],
            'name' => ['required', 'string', 'max:150'],
            'gardu_induk' => ['nullable', 'string', 'max:150'],
            'ulp' => ['nullable', 'string', 'max:150'],
        ]);

        $id = 'pyl-'.Str::lower(Str::random(8));
        $now = now();
        DB::table('penyulangs')->insert([
            'id' => $id,
            'kode' => (string) $validated['kode'],
            'name' => (string) $validated['name'],
            'gardu_induk' => $validated['gardu_induk'] ?? null,
            'ulp' => $validated['ulp'] ?? null,
            'status' => 'AKTIF',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $audit->record((string) $request->user()?->name, $request->user()?->role, 'MasterData', "Menambah Penyulang {$validated['name']}", $id, 'Master Data');

        return back()->with('success', "Penyulang {$validated['name']} berhasil ditambahkan.");
    }

    public function destroyPenyulang(Request $request, string $penyulangId, AuditRecorder $audit): RedirectResponse
    {
        DB::table('penyulangs')->where('id', $penyulangId)->delete();
        $audit->record((string) $request->user()?->name, $request->user()?->role, 'MasterData', "Menghapus Penyulang {$penyulangId}", $penyulangId, 'Master Data');

        return back()->with('success', 'Data Penyulang berhasil dihapus.');
    }

    public function storeMaterialContract(Request $request, AuditRecorder $audit): RedirectResponse
    {
        $validated = $request->validate([
            'nota_dinas' => ['required', 'string', 'max:150'],
            'judul_pengadaan' => ['required', 'string', 'max:255'],
            'nomor_spk' => ['required', 'string', 'max:150'],
            'nama_vendor' => ['required', 'string', 'max:200'],
            'nilai_spk' => ['required', 'numeric', 'min:0'],
            'valid_from' => ['nullable', 'string', 'max:40'],
            'valid_to' => ['nullable', 'string', 'max:40'],
        ]);

        $id = 'mc-'.Str::lower(Str::random(8));
        $now = now();
        DB::table('material_contracts')->insert([
            'id' => $id,
            'nota_dinas' => (string) $validated['nota_dinas'],
            'judul_pengadaan' => (string) $validated['judul_pengadaan'],
            'nilai_rab_nodin' => (float) $validated['nilai_spk'],
            'nomor_spk' => (string) $validated['nomor_spk'],
            'nama_vendor' => (string) $validated['nama_vendor'],
            'nilai_spk' => (float) $validated['nilai_spk'],
            'valid_from' => (string) ($validated['valid_from'] ?? '01 Jan 2026'),
            'valid_to' => (string) ($validated['valid_to'] ?? '31 Des 2026'),
            'status' => 'AKTIF',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $audit->record((string) $request->user()?->name, $request->user()?->role, 'MasterData', "Menambah Kontrak Material {$validated['nomor_spk']}", $id, 'Master Data');

        return back()->with('success', "Kontrak Material {$validated['nomor_spk']} berhasil ditambahkan.");
    }

    public function destroyMaterialContract(Request $request, string $id, AuditRecorder $audit): RedirectResponse
    {
        DB::table('material_contracts')->where('id', $id)->delete();
        $audit->record((string) $request->user()?->name, $request->user()?->role, 'MasterData', "Menghapus Kontrak Material {$id}", $id, 'Master Data');

        return back()->with('success', 'Kontrak Material berhasil dihapus.');
    }

    public function upsertConstructionRule(Request $request, AuditRecorder $audit): RedirectResponse
    {
        $validated = $request->validate([
            'network' => ['required', 'string', 'max:50'],
            'tiang_label' => ['required', 'string', 'max:120'],
            'konstruksi_label' => ['required', 'string', 'max:120'],
            'conductor_label' => ['required', 'string', 'max:120'],
            'tiang_list' => ['required', 'array', 'min:1'],
            'tiang_list.*' => ['required', 'string', 'max:100'],
            'konstruksi_list' => ['required', 'array', 'min:1'],
            'konstruksi_list.*' => ['required', 'string', 'max:100'],
        ]);

        $network = strtoupper(trim((string) $validated['network']));
        $tiangList = array_values(array_unique(array_filter(array_map(
            static fn (mixed $v): string => trim((string) $v),
            $validated['tiang_list']
        ), static fn (string $v): bool => $v !== '')));
        $konstruksiList = array_values(array_unique(array_filter(array_map(
            static fn (mixed $v): string => trim((string) $v),
            $validated['konstruksi_list']
        ), static fn (string $v): bool => $v !== '')));

        ConstructionRule::query()->updateOrCreate(
            ['network' => $network],
            [
                'tiang_label' => trim((string) $validated['tiang_label']),
                'konstruksi_label' => trim((string) $validated['konstruksi_label']),
                'conductor_label' => trim((string) $validated['conductor_label']),
                'tiang_list' => $tiangList,
                'konstruksi_list' => $konstruksiList,
            ]
        );

        $audit->record(
            user: (string) $request->user()?->name,
            role: $request->user()?->role,
            module: 'MasterData',
            activity: "Menyimpan Standar Konstruksi jaringan {$network} (".count($tiangList).' tiang, '.count($konstruksiList).' konstruksi)',
            object: $network,
            source: 'Master Standar Konstruksi',
        );

        return back()->with('success', "Standar Konstruksi jaringan {$network} berhasil disimpan.");
    }

    public function destroyConstructionRule(Request $request, string $network, AuditRecorder $audit): RedirectResponse
    {
        $normalized = strtoupper(trim($network));
        ConstructionRule::query()->where('network', $normalized)->delete();
        $audit->record(
            user: (string) $request->user()?->name,
            role: $request->user()?->role,
            module: 'MasterData',
            activity: "Menghapus Standar Konstruksi jaringan {$normalized}",
            object: $normalized,
            source: 'Master Standar Konstruksi',
        );

        return back()->with('success', "Standar Konstruksi jaringan {$normalized} berhasil dihapus.");
    }

    public function updateContract(Request $request, string $contractId, AuditRecorder $audit): RedirectResponse
    {
        $existing = DB::table('contracts')->where('id', $contractId)->first();
        if ($existing === null) {
            return back()->with('error', 'Kontrak KHS tidak ditemukan.');
        }

        $validated = $request->validate([
            'spk_number' => ['required', 'string', 'max:150'],
            'title' => ['required', 'string', 'max:255'],
            'vendor_id' => ['required', 'string', 'exists:vendors,id'],
            'jenis_pekerjaan' => ['required', 'string', 'in:Paket 1,Paket 2,Tiang'],
            'tipe_pengadaan' => ['nullable', 'string', 'max:50'],
            'total_pagu' => ['required', 'numeric', 'min:0'],
            'valid_from' => ['nullable', 'string', 'max:40'],
            'valid_to' => ['nullable', 'string', 'max:40'],
            'supervisor_name' => ['nullable', 'string', 'max:150'],
            'status' => ['nullable', 'string', 'in:AKTIF,NONAKTIF'],
        ]);

        $vendor = DB::table('vendors')->where('id', $validated['vendor_id'])->first();
        $totalPagu = (float) $validated['total_pagu'];
        $usedPagu = (float) ($existing->used_pagu ?? 0);
        $sisaPagu = max(0.0, $totalPagu - $usedPagu);

        DB::table('contracts')->where('id', $contractId)->update([
            'spk_number' => trim((string) $validated['spk_number']),
            'title' => trim((string) $validated['title']),
            'vendor_id' => (string) $validated['vendor_id'],
            'vendor_name' => (string) ($vendor?->name ?? $existing->vendor_name),
            'jenis_pekerjaan' => (string) $validated['jenis_pekerjaan'],
            'tipe_pengadaan' => (string) ($validated['tipe_pengadaan'] ?? $existing->tipe_pengadaan),
            'total_pagu' => $totalPagu,
            'sisa_pagu' => $sisaPagu,
            'valid_from' => (string) ($validated['valid_from'] ?? $existing->valid_from),
            'valid_to' => (string) ($validated['valid_to'] ?? $existing->valid_to),
            'supervisor_name' => $validated['supervisor_name'] ?? $existing->supervisor_name,
            'status' => (string) ($validated['status'] ?? $existing->status),
            'updated_at' => now(),
        ]);

        $audit->record(
            user: (string) $request->user()?->name,
            role: $request->user()?->role,
            module: 'MasterData',
            activity: "Memperbarui Kontrak KHS {$validated['spk_number']}",
            object: $contractId,
            source: 'Master Data',
        );

        return back()->with('success', "Kontrak KHS {$validated['spk_number']} berhasil diperbarui.");
    }

    public function updateMaterialContract(Request $request, string $id, AuditRecorder $audit): RedirectResponse
    {
        $validated = $request->validate([
            'nota_dinas' => ['required', 'string', 'max:150'],
            'judul_pengadaan' => ['required', 'string', 'max:255'],
            'nomor_spk' => ['required', 'string', 'max:150'],
            'nama_vendor' => ['required', 'string', 'max:200'],
            'nilai_spk' => ['required', 'numeric', 'min:0'],
            'valid_from' => ['nullable', 'string', 'max:40'],
            'valid_to' => ['nullable', 'string', 'max:40'],
            'status' => ['nullable', 'string', 'in:AKTIF,SELESAI,NONAKTIF'],
        ]);

        DB::table('material_contracts')->where('id', $id)->update([
            'nota_dinas' => trim((string) $validated['nota_dinas']),
            'judul_pengadaan' => trim((string) $validated['judul_pengadaan']),
            'nomor_spk' => trim((string) $validated['nomor_spk']),
            'nama_vendor' => trim((string) $validated['nama_vendor']),
            'nilai_spk' => (float) $validated['nilai_spk'],
            'nilai_rab_nodin' => (float) $validated['nilai_spk'],
            'valid_from' => (string) ($validated['valid_from'] ?? '01 Jan 2026'),
            'valid_to' => (string) ($validated['valid_to'] ?? '31 Des 2026'),
            'status' => (string) ($validated['status'] ?? 'AKTIF'),
            'updated_at' => now(),
        ]);

        $audit->record((string) $request->user()?->name, $request->user()?->role, 'MasterData', "Memperbarui Kontrak Material {$validated['nomor_spk']}", $id, 'Master Data');

        return back()->with('success', "Kontrak Material {$validated['nomor_spk']} berhasil diperbarui.");
    }

    public function updateVendor(Request $request, string $vendorId, AuditRecorder $audit): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:200'],
            'director' => ['required', 'string', 'max:150'],
            'address' => ['nullable', 'string', 'max:400'],
            'phone' => ['required', 'string', 'max:60'],
            'email' => ['required', 'email', 'max:150'],
            'jenis_pekerjaan' => ['nullable', 'array'],
            'valid_to' => ['nullable', 'string', 'max:40'],
            'status' => ['nullable', 'string', 'in:AKTIF,NONAKTIF'],
        ]);

        DB::table('vendors')->where('id', $vendorId)->update([
            'name' => trim((string) $validated['name']),
            'director' => trim((string) $validated['director']),
            'address' => trim((string) ($validated['address'] ?? 'UP3 Banten Selatan')),
            'phone' => trim((string) $validated['phone']),
            'email' => trim((string) $validated['email']),
            'jenis_pekerjaan' => json_encode($validated['jenis_pekerjaan'] ?? ['Paket 1']),
            'valid_to' => trim((string) ($validated['valid_to'] ?? '31 Des 2026')),
            'status' => (string) ($validated['status'] ?? 'AKTIF'),
            'updated_at' => now(),
        ]);

        $audit->record((string) $request->user()?->name, $request->user()?->role, 'MasterData', "Memperbarui Mitra Vendor {$validated['name']}", $vendorId, 'Master Data');

        return back()->with('success', "Mitra Vendor {$validated['name']} berhasil diperbarui.");
    }

    public function updateSupervisor(Request $request, string $supervisorId, AuditRecorder $audit): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'role' => ['required', 'string', 'max:150'],
            'category' => ['required', 'string', 'in:Pengawas 1,Pengawas 2'],
            'unit' => ['required', 'string', 'max:150'],
            'nip' => ['nullable', 'string', 'max:60'],
            'phone' => ['nullable', 'string', 'max:60'],
            'status' => ['nullable', 'string', 'in:AKTIF,NONAKTIF'],
        ]);

        DB::table('supervisors')->where('id', $supervisorId)->update([
            'name' => trim((string) $validated['name']),
            'role' => trim((string) $validated['role']),
            'category' => (string) $validated['category'],
            'unit' => trim((string) $validated['unit']),
            'nip' => $validated['nip'] ?? null,
            'phone' => $validated['phone'] ?? null,
            'status' => (string) ($validated['status'] ?? 'AKTIF'),
            'updated_at' => now(),
        ]);

        $audit->record((string) $request->user()?->name, $request->user()?->role, 'MasterData', "Memperbarui Data Pengawas {$validated['name']}", $supervisorId, 'Master Data');

        return back()->with('success', "Data Pengawas {$validated['name']} berhasil diperbarui.");
    }

    public function updateUlp(Request $request, string $ulpId, AuditRecorder $audit): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['nullable', 'string', 'max:40'],
            'name' => ['required', 'string', 'max:150'],
            'address' => ['nullable', 'string', 'max:255'],
        ]);

        DB::table('ulps')->where('id', $ulpId)->update([
            'code' => $validated['code'] ?? null,
            'name' => trim((string) $validated['name']),
            'address' => $validated['address'] ?? null,
            'updated_at' => now(),
        ]);

        $audit->record((string) $request->user()?->name, $request->user()?->role, 'MasterData', "Memperbarui ULP {$validated['name']}", $ulpId, 'Master Data');

        return back()->with('success', "ULP {$validated['name']} berhasil diperbarui.");
    }

    public function updatePenyulang(Request $request, string $penyulangId, AuditRecorder $audit): RedirectResponse
    {
        $validated = $request->validate([
            'kode' => ['nullable', 'string', 'max:60'],
            'name' => ['required', 'string', 'max:150'],
            'gardu_induk' => ['nullable', 'string', 'max:150'],
            'ulp' => ['nullable', 'string', 'max:150'],
        ]);

        DB::table('penyulangs')->where('id', $penyulangId)->update([
            'kode' => $validated['kode'] ?? null,
            'name' => trim((string) $validated['name']),
            'gardu_induk' => $validated['gardu_induk'] ?? null,
            'ulp' => $validated['ulp'] ?? null,
            'updated_at' => now(),
        ]);

        $audit->record((string) $request->user()?->name, $request->user()?->role, 'MasterData', "Memperbarui Penyulang {$validated['name']}", $penyulangId, 'Master Data');

        return back()->with('success', "Penyulang {$validated['name']} berhasil diperbarui.");
    }
}
