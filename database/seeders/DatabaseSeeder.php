<?php

declare(strict_types=1);

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $password = Hash::make('password');
        $now = now();

        // 1. Users (8 Roles RBAC)
        $users = [
            ['id' => 'usr-superadmin', 'name' => 'Budi Santoso, S.T.', 'username' => 'superadmin', 'role' => 'Super Admin', 'unit' => 'UP3 Banten Selatan', 'nip' => '8210342AB', 'phone' => '0812-1000-0001', 'email' => 'superadmin@pln.co.id'],
            ['id' => 'usr-surveyor', 'name' => 'Ahmad Fauzi', 'username' => 'surveyor', 'role' => 'Admin Survey', 'unit' => 'ULP Rangkasbitung', 'nip' => '9518001EF', 'phone' => '0813-2000-0002', 'email' => 'survey.rangkas@pln.co.id'],
            ['id' => 'usr-daftung', 'name' => 'Hendra Prasetyo', 'username' => 'admindaftung', 'role' => 'Admin Daftung', 'unit' => 'UP3 Banten Selatan', 'nip' => '9114002CD', 'phone' => '0812-3000-0003', 'email' => 'daftung.up3bts@pln.co.id'],
            ['id' => 'usr-adminwo', 'name' => 'Faisal Reza, S.T.', 'username' => 'adminwo', 'role' => 'Admin WO', 'unit' => 'UP3 Banten Selatan', 'nip' => '8913003GH', 'phone' => '0811-4000-0004', 'email' => 'wo.up3bts@pln.co.id'],
            ['id' => 'usr-pengawas-hasian', 'name' => 'Hasian Sitorus', 'username' => 'pengawas.hasian', 'role' => 'Pengawas', 'supervisor_id' => 'sup-1', 'supervisor_name' => 'Hasian Sitorus', 'unit' => 'UP3 Banten Selatan (TC Lola Konstruksi)', 'nip' => '8914234ZY', 'phone' => '0812-3456-7890', 'email' => 'hasian.sitorus@pln.co.id'],
            ['id' => 'usr-pengawas-daud', 'name' => 'Daud Febrizer', 'username' => 'pengawas.daud', 'role' => 'Pengawas', 'supervisor_id' => 'sup-3', 'supervisor_name' => 'Daud Febrizer', 'unit' => 'ULP Rangkasbitung (TL Teknik)', 'nip' => '9417652CD', 'phone' => '0811-2233-4455', 'email' => 'daud.febrizer@pln.co.id'],
            ['id' => 'usr-vendor-hilman', 'name' => 'Hilman Sukmana (PT. HILMAN)', 'username' => 'vendor.hilman', 'role' => 'Vendor', 'vendor_id' => 'v-1', 'vendor_name' => 'PT. HILMAN PRIMA PERKASA', 'phone' => '(0252) 201889', 'email' => 'kontrak@hilmanprima.co.id'],
            ['id' => 'usr-vendor-energi', 'name' => 'Bambang Irawan (PT. ENERGI BANTEN)', 'username' => 'vendor.energi', 'role' => 'Vendor', 'vendor_id' => 'v-4', 'vendor_name' => 'PT. ENERGI BANTEN SEJAHTERA', 'phone' => '(0254) 849200', 'email' => 'info@energibanten.co.id'],
            ['id' => 'usr-gudang', 'name' => 'Siti Rahmawati', 'username' => 'admingudang', 'role' => 'Admin Gudang', 'unit' => 'Gudang Logistik UP3 Banten Selatan', 'nip' => '9316004KL', 'phone' => '0812-7000-0007', 'email' => 'gudang.up3bts@pln.co.id'],
            ['id' => 'usr-asman', 'name' => 'Wegig Didik Kurniawan', 'username' => 'asman.konstruksi', 'role' => 'Approval', 'unit' => 'Asisten Manajer Konstruksi UP3 BTS', 'nip' => '8511005MN', 'phone' => '0811-9000-0009', 'email' => 'asman.konstruksi@pln.co.id'],
        ];

        foreach ($users as $u) {
            DB::table('users')->updateOrInsert(['id' => $u['id']], [
                'name' => $u['name'],
                'username' => $u['username'],
                'email' => $u['email'] ?? null,
                'password' => $password,
                'role' => $u['role'],
                'vendor_id' => $u['vendor_id'] ?? null,
                'vendor_name' => $u['vendor_name'] ?? null,
                'supervisor_id' => $u['supervisor_id'] ?? null,
                'supervisor_name' => $u['supervisor_name'] ?? null,
                'nip' => $u['nip'] ?? null,
                'unit' => $u['unit'] ?? null,
                'phone' => $u['phone'] ?? null,
                'status' => 'AKTIF',
                'must_change_pass' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        // 2. ULPs
        $ulps = [
            ['id' => 'ulp-1', 'code' => '53211', 'name' => 'ULP Rangkasbitung', 'address' => 'Jl. Multatuli No. 1, Rangkasbitung, Kab. Lebak', 'manager' => 'Daud Febrizer'],
            ['id' => 'ulp-2', 'code' => '53221', 'name' => 'ULP Pandeglang', 'address' => 'Jl. Raya Labuan KM 2, Pandeglang', 'manager' => 'Budi Santoso'],
            ['id' => 'ulp-3', 'code' => '53231', 'name' => 'ULP Malingping', 'address' => 'Jl. Raya Bayah - Malingping, Kab. Lebak', 'manager' => 'Rahmat Hidayat'],
            ['id' => 'ulp-4', 'code' => '53241', 'name' => 'ULP Labuan', 'address' => 'Jl. Jenderal Sudirman, Labuan, Kab. Pandeglang', 'manager' => 'Ari Wibowo'],
        ];
        foreach ($ulps as $idx => $ulp) {
            DB::table('ulps')->updateOrInsert(['id' => $ulp['id']], [...$ulp, 'status' => 'AKTIF', 'sys_idx' => $idx, 'created_at' => $now, 'updated_at' => $now]);
        }

        // 3. Penyulangs
        $penyulangs = [
            ['id' => 'pyl-1', 'kode' => 'PYL-RKB-01', 'name' => 'CITRA', 'gardu_induk' => 'RANGKASBITUNG BARU (ONA)', 'ulp' => 'ULP Rangkasbitung'],
            ['id' => 'pyl-2', 'kode' => 'PYL-RKB-02', 'name' => 'P. Leuwidamar', 'gardu_induk' => 'RANGKASBITUNG BARU (ONA)', 'ulp' => 'ULP Rangkasbitung'],
            ['id' => 'pyl-3', 'kode' => 'PYL-RKB-03', 'name' => 'P. Maja', 'gardu_induk' => 'RANGKASBITUNG BARU (ONA)', 'ulp' => 'ULP Rangkasbitung'],
            ['id' => 'pyl-4', 'kode' => 'PYL-PDG-01', 'name' => 'P. Saketi', 'gardu_induk' => 'GI Menes', 'ulp' => 'ULP Pandeglang'],
            ['id' => 'pyl-5', 'kode' => 'PYL-LBN-01', 'name' => 'P. Cigeulis', 'gardu_induk' => 'GI Menes', 'ulp' => 'ULP Labuan'],
            ['id' => 'pyl-6', 'kode' => 'PYL-MLP-01', 'name' => 'P. Bayah', 'gardu_induk' => 'GI Bayah', 'ulp' => 'ULP Malingping'],
        ];
        foreach ($penyulangs as $idx => $pyl) {
            DB::table('penyulangs')->updateOrInsert(['id' => $pyl['id']], [...$pyl, 'status' => 'AKTIF', 'sys_idx' => $idx, 'created_at' => $now, 'updated_at' => $now]);
        }

        // 4. Vendors
        $vendors = [
            ['id' => 'v-1', 'name' => 'PT. HILMAN PRIMA PERKASA', 'director' => 'Hilman Sukmana, S.T.', 'address' => 'Jl. Raya Pandeglang Km. 4, Rangkasbitung, Banten', 'phone' => '(0252) 201889', 'email' => 'kontrak@hilmanprima.co.id', 'jenis_pekerjaan' => json_encode(['Tiang', 'Paket 1', 'Paket 2']), 'valid_from' => '01 Jan 2026', 'valid_to' => '31 Des 2026', 'bank_account' => 'Bank Mandiri 155-00-0988776-1', 'npwp' => '01.442.891.2-419.000', 'paket_type' => 'BOTH'],
            ['id' => 'v-2', 'name' => 'PT. TAWAKAL KARYA TEKNIK', 'director' => 'H. Tubagus Mulyadi', 'address' => 'Komp. Grand Banten Blok B No. 12, Serang, Banten', 'phone' => '(0254) 849201', 'email' => 'adm@tawakalkarya.com', 'jenis_pekerjaan' => json_encode(['Paket 2']), 'valid_from' => '01 Jan 2026', 'valid_to' => '31 Des 2026', 'bank_account' => 'BRI 0089-01-002345-50-8', 'npwp' => '02.889.123.4-401.000', 'paket_type' => 'PAKET_2'],
            ['id' => 'v-3', 'name' => 'PT. HALEYORA POWERINDO', 'director' => 'Rizal Kurniawan, M.T.', 'address' => 'Jl. Jenderal Sudirman No. 88, Cilegon, Banten', 'phone' => '(0254) 391120', 'email' => 'ops.banten@haleyorapower.co.id', 'jenis_pekerjaan' => json_encode(['Tiang', 'Paket 1']), 'valid_from' => '15 Jan 2026', 'valid_to' => '31 Des 2026', 'bank_account' => 'BNI 021-9988776', 'npwp' => '03.112.556.7-418.000', 'paket_type' => 'PAKET_1'],
            ['id' => 'v-4', 'name' => 'PT. ENERGI BANTEN SEJAHTERA', 'director' => 'Ir. Dedi Setiadi', 'address' => 'Jl. Raya Malingping-Bayah Km. 2, Lebak, Banten', 'phone' => '(0252) 508219', 'email' => 'admin@energibanten.com', 'jenis_pekerjaan' => json_encode(['Tiang']), 'valid_from' => '01 Jan 2026', 'valid_to' => '31 Des 2026', 'bank_account' => 'BJB 0012-34-567890-1', 'npwp' => '01.993.441.8-419.000', 'paket_type' => 'BOTH'],
        ];
        foreach ($vendors as $idx => $v) {
            DB::table('vendors')->updateOrInsert(['id' => $v['id']], [...$v, 'status' => 'AKTIF', 'sys_idx' => $idx, 'created_at' => $now, 'updated_at' => $now]);
        }

        // 5. Supervisors
        $supervisors = [
            ['id' => 'sup-1', 'name' => 'Hasian Sitorus', 'role' => 'TC Lola Konstruksi', 'category' => 'Pengawas 1', 'unit' => 'UP3 Banten Selatan', 'nip' => '8914234ZY', 'phone' => '0812-3456-7890'],
            ['id' => 'sup-2', 'name' => 'Winnetou Chandra Sadli', 'role' => 'Officer Kinerja Konstruksi', 'category' => 'Pengawas 1', 'unit' => 'UP3 Banten Selatan', 'nip' => '9216781AB', 'phone' => '0813-8888-9999'],
            ['id' => 'sup-3', 'name' => 'Daud Febrizer', 'role' => 'TL Teknik ULP Rangkasbitung', 'category' => 'Pengawas 2', 'unit' => 'ULP Rangkasbitung', 'nip' => '9417652CD', 'phone' => '0811-2233-4455'],
            ['id' => 'sup-4', 'name' => 'Rahmat Hidayat', 'role' => 'TL Teknik ULP Malingping', 'category' => 'Pengawas 2', 'unit' => 'ULP Malingping', 'nip' => '9115432EF', 'phone' => '0812-9988-7766'],
            ['id' => 'sup-5', 'name' => 'Budi Santoso', 'role' => 'TL Teknik ULP Pandeglang', 'category' => 'Pengawas 2', 'unit' => 'ULP Pandeglang', 'nip' => '9014321GH', 'phone' => '0815-4433-2211'],
            ['id' => 'sup-6', 'name' => 'Ari Wibowo', 'role' => 'TL Teknik ULP Labuan', 'category' => 'Pengawas 2', 'unit' => 'ULP Labuan', 'nip' => '9316543JK', 'phone' => '0817-6655-4433'],
        ];
        foreach ($supervisors as $idx => $s) {
            DB::table('supervisors')->updateOrInsert(['id' => $s['id']], [...$s, 'status' => 'AKTIF', 'sys_idx' => $idx, 'created_at' => $now, 'updated_at' => $now]);
        }

        // 6. KHS Contracts
        $contracts = [
            ['id' => 'c-1', 'spk_number' => '0021.PJ/DAN.02.03/UP3-BTS/2026', 'title' => 'Kontrak KHS Jasa Konstruksi Distribusi JTM & Gardu Distribusi', 'vendor_id' => 'v-1', 'vendor_name' => 'PT. HILMAN PRIMA PERKASA', 'jenis_pekerjaan' => 'Paket 1', 'tipe_pengadaan' => 'JASA', 'nilai_kontrak' => 3500000000, 'total_pagu' => 3500000000, 'used_pagu' => 425000000, 'sisa_pagu' => 3075000000, 'valid_from' => '02 Jan 2026', 'valid_to' => '31 Des 2026', 'nomor_amandemen' => '0021.PJ.AMD-01/DAN.02.03/UP3-BTS/2026', 'amandemen_waktu' => '31 Mar 2027', 'supervisor_name' => 'Hasian Sitorus (TC Lola Konstruksi)', 'supervisor_role' => 'TC Lola Konstruksi', 'created_at_label' => '2026-01-02', 'paket_type' => 'PAKET_1'],
            ['id' => 'c-2', 'spk_number' => '0022.PJ/DAN.02.03/UP3-BTS/2026', 'title' => 'Kontrak KHS Jasa Konstruksi Distribusi JTR & Sambungan Rumah (SR)', 'vendor_id' => 'v-2', 'vendor_name' => 'PT. TAWAKAL KARYA TEKNIK', 'jenis_pekerjaan' => 'Paket 2', 'tipe_pengadaan' => 'JASA', 'nilai_kontrak' => 2000000000, 'total_pagu' => 2000000000, 'used_pagu' => 280000000, 'sisa_pagu' => 1720000000, 'valid_from' => '02 Jan 2026', 'valid_to' => '31 Des 2026', 'nomor_amandemen' => '0022.PJ.AMD-01/DAN.02.03/UP3-BTS/2026', 'amandemen_waktu' => '22 Nov 2026', 'supervisor_name' => 'Daud Febrizer (TL Teknik ULP Rangkasbitung)', 'supervisor_role' => 'TL Teknik ULP Rangkasbitung', 'created_at_label' => '2026-01-02', 'paket_type' => 'PAKET_2'],
            ['id' => 'c-3', 'spk_number' => '0023.PJ/DAN.02.03/UP3-BTS/2026', 'title' => 'Kontrak KHS Pengadaan Material Distribusi & Tiang Beton', 'vendor_id' => 'v-4', 'vendor_name' => 'PT. ENERGI BANTEN SEJAHTERA', 'jenis_pekerjaan' => 'Tiang', 'tipe_pengadaan' => 'MATERIAL', 'nilai_kontrak' => 1800000000, 'total_pagu' => 1800000000, 'used_pagu' => 320000000, 'sisa_pagu' => 1480000000, 'valid_from' => '02 Jan 2026', 'valid_to' => '31 Des 2026', 'nomor_amandemen' => null, 'amandemen_waktu' => null, 'supervisor_name' => 'Winnetou Chandra Sadli (Officer Kinerja Konstruksi)', 'supervisor_role' => 'Officer Kinerja Konstruksi', 'created_at_label' => '2026-01-02', 'paket_type' => 'PAKET_1'],
            ['id' => 'c-4', 'spk_number' => '0024.PJ/DAN.02.03/UP3-BTS/2026', 'title' => 'Kontrak KHS Jasa & Material Pemasangan Tiang Distribusi TM/TR', 'vendor_id' => 'v-3', 'vendor_name' => 'PT. HALEYORA POWERINDO', 'jenis_pekerjaan' => 'Tiang', 'tipe_pengadaan' => 'JASA & MATERIAL', 'nilai_kontrak' => 2500000000, 'total_pagu' => 2500000000, 'used_pagu' => 650000000, 'sisa_pagu' => 1850000000, 'valid_from' => '15 Jan 2026', 'valid_to' => '31 Des 2026', 'nomor_amandemen' => '0024.PJ.AMD-01/DAN.02.03/UP3-BTS/2026', 'amandemen_waktu' => '25 Nov 2026', 'supervisor_name' => 'Daud Febrizer (TL Teknik ULP Rangkasbitung)', 'supervisor_role' => 'TL Teknik ULP Rangkasbitung', 'created_at_label' => '2026-01-15', 'paket_type' => 'PAKET_1'],
        ];
        foreach ($contracts as $idx => $c) {
            DB::table('contracts')->updateOrInsert(['id' => $c['id']], [...$c, 'status' => 'AKTIF', 'sys_idx' => $idx, 'created_at' => $now, 'updated_at' => $now]);
        }

        // 7. Construction Rules
        DB::table('construction_rules')->updateOrInsert(['network' => 'jtm'], [
            'tiang_label' => 'Tiang',
            'konstruksi_label' => 'Konstruksi TM (Standar)',
            'conductor_label' => 'Panjang Konduktor (m)',
            'tiang_list' => json_encode(['12/200', '12/350', '12/350 (GARDU)']),
            'konstruksi_list' => json_encode([
                'TM - 1B', 'TM - 2B', 'TM - 3B', 'TM - 4B', 'TM - 5B', 'TM - 6B', 'TM - 7B',
                'TM - 8B', 'TM - 9B', 'TM - 10B', 'TM - 11B', 'TM - 12B', 'TM - 13B', 'TM - 14B',
                'GARDU CANTOL DISTRIBUSI', 'GARDU CANTOL KHUSUS', 'GARDU PORTAL DISTRIBUSI',
                'GARDU PORTAL KHUSUS', 'GARDU PORTAL RMU', 'GARDU BETON', 'STAYSET', 'KONTRAMASK', 'CO AFTAK',
            ]),
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::table('construction_rules')->updateOrInsert(['network' => 'jtr'], [
            'tiang_label' => 'Tiang',
            'konstruksi_label' => 'Konstruksi TR (Standar)',
            'conductor_label' => 'JTR 70 (m)',
            'tiang_list' => json_encode(['9/200', '9/350']),
            'konstruksi_list' => json_encode([
                'TR - 1B', 'TR - 2B', 'TR - 3B', 'TR - 4B', 'TR - 5B', 'TR - 6B', 'TR - 7B',
                'TR - 8B', 'TR - 9B', 'TR - 10B AWAL', 'TR - 10 B AKHIR', 'TR - 11B', 'PEMBUMIAN TR', 'STAY SET TR',
            ]),
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        // 8. Material Contracts
        DB::table('material_contracts')->updateOrInsert(['id' => 'mc-1'], [
            'nota_dinas' => '0128/DAN.02.01/UP3-BTS/2026',
            'tanggal_nota_dinas' => '12 Jan 2026',
            'judul_pengadaan' => 'Pengadaan Trafo Distribusi 20kV / 400V Tahap I Tahun 2026',
            'nilai_rab_nodin' => 1520000000,
            'nomor_spk' => '0015.PJ/DAN.02.01/UP3-BTS/2026',
            'nama_vendor' => 'PT. TRAFOINDO PRIMA PERKASA',
            'nilai_spk' => 1445000000,
            'valid_from' => '20 Jan 2026',
            'valid_to' => '30 Jun 2026',
            'status' => 'AKTIF',
            'keterangan' => 'Pengadaan material utama trafo gardu distribusi UP3 Banten Selatan',
            'sys_idx' => 0,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::table('material_contract_items')->updateOrInsert(['kontrak_id' => 'mc-1', 'id' => 'mi-1'], [
            'idx' => 0, 'kode' => 'M-TRF-250', 'deskripsi' => 'Trafo Distribusi 250 kVA 20kV / 400V 3 Phasa', 'satuan' => 'Unit', 'volume' => 4, 'harga_satuan' => 195000000, 'total_harga' => 780000000, 'keterangan' => 'Garansi pabrikan 5 tahun',
        ]);
        DB::table('material_contract_items')->updateOrInsert(['kontrak_id' => 'mc-1', 'id' => 'mi-2'], [
            'idx' => 1, 'kode' => 'M-TRF-160', 'deskripsi' => 'Trafo Distribusi 160 kVA 20kV / 400V 3 Phasa', 'satuan' => 'Unit', 'volume' => 3, 'harga_satuan' => 145000000, 'total_harga' => 435000000, 'keterangan' => 'SPLN D3.002',
        ]);

        // 9. Warehouse Stocks (representative PLN UP3 BTS inventory)
        $stocks = [
            ['code' => '1030097', 'name' => 'TRF DIS;;20kV/400V;3P;50kVA;Dyn5;OD', 'category' => 'Trafo', 'qty_fisik' => 10, 'qty_alokasi' => 3, 'qty_sisa' => 7, 'unit' => 'Unit', 'status' => 'Aman'],
            ['code' => '1030074', 'name' => 'TRF DIS;;20kV/400V;3P;100kVA;Dyn5;OD', 'category' => 'Trafo', 'qty_fisik' => 10, 'qty_alokasi' => 3, 'qty_sisa' => 7, 'unit' => 'Unit', 'status' => 'Aman'],
            ['code' => '1030075', 'name' => 'TRF DIS;;20kV/400V;3P;160kVA;Dyn5;OD', 'category' => 'Trafo', 'qty_fisik' => 1, 'qty_alokasi' => 0, 'qty_sisa' => 1, 'unit' => 'Unit', 'status' => 'Kritis'],
            ['code' => '1030077', 'name' => 'TRF DIS;D3;20kV/400V;3P;250kVA;Dyn5;OD', 'category' => 'Trafo', 'qty_fisik' => 2, 'qty_alokasi' => 0, 'qty_sisa' => 2, 'unit' => 'Unit', 'status' => 'Menipis'],
            ['code' => '3260161', 'name' => 'LVSB;DIST;3P;400V;250A;2LINE;OD', 'category' => 'Panel', 'qty_fisik' => 10, 'qty_alokasi' => 3, 'qty_sisa' => 7, 'unit' => 'Set', 'status' => 'Aman'],
            ['code' => '3110514', 'name' => 'CABLE PWR;NYY;1X70MM2;0.6/1KV;OH', 'category' => 'Kabel', 'qty_fisik' => 4009, 'qty_alokasi' => 1202, 'qty_sisa' => 2807, 'unit' => 'Meter', 'status' => 'Aman'],
            ['code' => '3050084', 'name' => 'CONDUCTOR;AAAC-S;150mm2;', 'category' => 'Kabel', 'qty_fisik' => 9215, 'qty_alokasi' => 2764, 'qty_sisa' => 6451, 'unit' => 'Meter', 'status' => 'Aman'],
            ['code' => '2090032', 'name' => 'LA;20-24kV;K;10kA;POLYMER;;', 'category' => 'Proteksi', 'qty_fisik' => 201, 'qty_alokasi' => 60, 'qty_sisa' => 141, 'unit' => 'Buah', 'status' => 'Aman'],
            ['code' => '3190012', 'name' => 'CUT OUT;24kV;6-100A;8kA;125kV', 'category' => 'Proteksi', 'qty_fisik' => 4, 'qty_alokasi' => 2, 'qty_sisa' => 2, 'unit' => 'Buah', 'status' => 'Menipis'],
            ['code' => '3070151', 'name' => 'ISOLATOR;PINPOST;PORC;24KV;;12.5kN', 'category' => 'Isolator', 'qty_fisik' => 2043, 'qty_alokasi' => 612, 'qty_sisa' => 1431, 'unit' => 'Buah', 'status' => 'Aman'],
            ['code' => '3040329', 'name' => 'POLE ACC; STAYSET TM', 'category' => 'Aksesori', 'qty_fisik' => 66, 'qty_alokasi' => 19, 'qty_sisa' => 47, 'unit' => 'Set', 'status' => 'Aman'],
            ['code' => '4120467', 'name' => 'BOX APP TRPDU LKP MCCB SHT TRIP;CT 0,5S;; 53 KVA', 'category' => 'APP', 'qty_fisik' => 3, 'qty_alokasi' => 2, 'qty_sisa' => 1, 'unit' => 'Set', 'status' => 'Kritis'],
        ];
        foreach ($stocks as $idx => $st) {
            DB::table('stocks')->updateOrInsert(['code' => $st['code']], [
                ...$st,
                'qty_sap' => $st['qty_fisik'],
                'qty_mrwi' => 0,
                'last_updated_at' => '17 Des 2026',
                'sys_idx' => $idx,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        // 10. Sample Operational Records (for vivid Dashboard preview)
        DB::table('surveys')->updateOrInsert(['id' => 'SRV-2026-0001'], [
            'customer_name' => 'PT. BANTEN AGRO MANDIRI',
            'idpel' => '532110048912',
            'job_type' => 'Pasang Baru TM',
            'status' => 'Siap Apply WO',
            'created_at_label' => '15 Des 2026 09:15',
            'location' => 'Cibadak, Rangkasbitung',
            'ulp' => 'ULP Rangkasbitung',
            'penyulang' => 'CITRA',
            'daya' => '197000 VA',
            'tarif' => 'I-2',
            'officer_name' => 'Ahmad Fauzi',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::table('surveys')->updateOrInsert(['id' => 'SRV-2026-0002'], [
            'customer_name' => 'PERUM GRIYA RANGKAS INDAH',
            'idpel' => '532110049021',
            'job_type' => 'Perluasan JTR',
            'status' => 'Masuk Antrean AP2T',
            'created_at_label' => '16 Des 2026 14:20',
            'location' => 'Maja, Kab. Lebak',
            'ulp' => 'ULP Rangkasbitung',
            'penyulang' => 'P. Maja',
            'daya' => '53000 VA',
            'tarif' => 'R-2',
            'officer_name' => 'Ahmad Fauzi',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::table('daftungs')->updateOrInsert(['id' => 'DFT-2026-0001'], [
            'idpel' => '532110048912',
            'customer_name' => 'PT. BANTEN AGRO MANDIRI',
            'source' => 'Survey Lapangan',
            'wo_issued' => 'Sebagian',
            'nidi' => true,
            'slo' => true,
            'status' => 'Siap Terbit WO',
            'survey_id' => 'SRV-2026-0001',
            'daya' => '197000 VA',
            'tarif' => 'I-2',
            'ulp' => 'ULP Rangkasbitung',
            'location' => 'Cibadak, Rangkasbitung',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::table('work_orders')->updateOrInsert(['id' => 'WO-P1-2026-0001'], [
            'no_work_order' => '0001.WO-P1/UP3-BTS/2026',
            'customer_name' => 'PT. BANTEN AGRO MANDIRI',
            'idpel' => '532110048912',
            'category' => 'Paket 1',
            'vendor' => 'PT. HILMAN PRIMA PERKASA',
            'supervisor' => 'Hasian Sitorus',
            'supervisor1' => 'Hasian Sitorus',
            'supervisor2' => 'Daud Febrizer',
            'contract_id' => 'c-1',
            'spk_number' => '0021.PJ/DAN.02.03/UP3-BTS/2026',
            'progress' => 65,
            'progress_material' => 80,
            'progress_jasa' => 50,
            'status' => 'Konstruksi',
            'approval_status' => 'APPROVED',
            'reservation_status' => 'Terreservasi',
            'ulp' => 'ULP Rangkasbitung',
            'daftung_id' => 'DFT-2026-0001',
            'survey_id' => 'SRV-2026-0001',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::table('work_orders')->updateOrInsert(['id' => 'WO-TB-2026-0002'], [
            'no_work_order' => '0002.WO-TB/UP3-BTS/2026',
            'customer_name' => 'PT. BANTEN AGRO MANDIRI',
            'idpel' => '532110048912',
            'category' => 'Tiang',
            'vendor' => 'PT. HALEYORA POWERINDO',
            'supervisor' => 'Daud Febrizer',
            'supervisor1' => 'Hasian Sitorus',
            'supervisor2' => 'Daud Febrizer',
            'contract_id' => 'c-4',
            'spk_number' => '0024.PJ/DAN.02.03/UP3-BTS/2026',
            'progress' => 15,
            'status' => 'Menunggu Persetujuan',
            'approval_status' => 'PENDING',
            'reservation_status' => 'Belum Reservasi',
            'ulp' => 'ULP Rangkasbitung',
            'daftung_id' => 'DFT-2026-0001',
            'survey_id' => 'SRV-2026-0001',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        // 11. Initial Audit & SliceMeta
        if (DB::table('audits')->count() === 0) {
            DB::table('audits')->insert([
                [
                    'time' => '17 Des 2026 09:00',
                    'user' => 'Sistem',
                    'role' => 'Super Admin',
                    'module' => 'Core',
                    'activity' => 'Inisialisasi PROMOTOR PLN v2.0 (Laravel + Inertia + React) dengan data master UP3 Banten Selatan',
                    'object' => 'SYS-SEED-V2',
                    'source' => 'DatabaseSeeder',
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'time' => '17 Des 2026 09:15',
                    'user' => 'Faisal Reza, S.T.',
                    'role' => 'Admin WO',
                    'module' => 'WorkOrder',
                    'activity' => 'Menerbitkan WO Paket 1 (0001.WO-P1/UP3-BTS/2026) untuk PT. BANTEN AGRO MANDIRI',
                    'object' => 'WO-P1-2026-0001',
                    'source' => 'WorkOrder',
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
            ]);
        }

        foreach (['surveys', 'daftungs', 'work_orders', 'stocks', 'contracts', 'sweepings'] as $slice) {
            DB::table('slice_metas')->updateOrInsert(['slice' => $slice], [
                'version' => 1,
                'updated_by' => 'seed',
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }
}
