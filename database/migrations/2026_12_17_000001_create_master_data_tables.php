<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vendors', function (Blueprint $table): void {
            $table->string('id', 64)->primary();
            $table->string('name');
            $table->string('director');
            $table->text('address');
            $table->string('npwp', 50)->nullable();
            $table->string('phone', 50);
            $table->string('email');
            $table->jsonb('jenis_pekerjaan')->default('[]');
            $table->string('valid_from', 40);
            $table->string('valid_to', 40);
            $table->string('status', 30)->default('AKTIF');
            $table->string('bank_account')->nullable();
            $table->string('paket_type', 30)->nullable();
            $table->integer('sys_idx')->default(0);
            $table->timestamps();
        });

        Schema::create('contracts', function (Blueprint $table): void {
            $table->string('id', 64)->primary();
            $table->string('spk_number')->index();
            $table->string('title');
            $table->string('vendor_id', 64)->index();
            $table->string('vendor_name');
            $table->string('jenis_pekerjaan', 60);
            $table->string('tipe_pengadaan', 60);
            $table->double('nilai_kontrak')->default(0);
            $table->double('total_pagu')->default(0);
            $table->double('used_pagu')->default(0);
            $table->double('sisa_pagu')->default(0);
            $table->string('valid_from', 40);
            $table->string('valid_to', 40);
            $table->string('nomor_amandemen')->nullable();
            $table->string('amandemen_waktu', 40)->nullable();
            $table->string('supervisor_id', 64)->nullable();
            $table->string('supervisor_name')->nullable();
            $table->string('supervisor_role')->nullable();
            $table->string('status', 30)->default('AKTIF');
            $table->string('created_at_label', 40)->default('');
            $table->string('paket_type', 30)->nullable();
            $table->integer('sys_idx')->default(0);
            $table->timestamps();
        });

        Schema::create('material_contracts', function (Blueprint $table): void {
            $table->string('id', 64)->primary();
            $table->string('nota_dinas');
            $table->string('tanggal_nota_dinas', 40)->nullable();
            $table->string('judul_pengadaan')->nullable();
            $table->double('nilai_rab_nodin')->default(0);
            $table->string('nomor_spk')->index();
            $table->string('nama_vendor');
            $table->double('nilai_spk')->default(0);
            $table->string('valid_from', 40);
            $table->string('valid_to', 40);
            $table->string('status', 30)->default('AKTIF');
            $table->text('keterangan')->nullable();
            $table->integer('sys_idx')->default(0);
            $table->timestamps();
        });

        Schema::create('material_contract_items', function (Blueprint $table): void {
            $table->string('kontrak_id', 64);
            $table->string('id', 64);
            $table->integer('idx')->default(0);
            $table->string('kode', 64)->nullable();
            $table->text('deskripsi');
            $table->string('satuan', 40);
            $table->double('volume')->default(0);
            $table->double('harga_satuan')->default(0);
            $table->double('total_harga')->default(0);
            $table->text('keterangan')->nullable();

            $table->primary(['kontrak_id', 'id']);
            $table->foreign('kontrak_id')->references('id')->on('material_contracts')->cascadeOnDelete();
        });

        Schema::create('supervisors', function (Blueprint $table): void {
            $table->string('id', 64)->primary();
            $table->string('name');
            $table->string('role');
            $table->string('category', 50);
            $table->string('unit');
            $table->string('nip', 50)->nullable();
            $table->string('phone', 50)->nullable();
            $table->string('status', 30)->default('AKTIF');
            $table->integer('sys_idx')->default(0);
            $table->timestamps();
        });

        Schema::create('penyulangs', function (Blueprint $table): void {
            $table->string('id', 64)->primary();
            $table->string('kode', 64)->nullable();
            $table->string('name');
            $table->string('gardu_induk')->nullable();
            $table->string('ulp')->nullable();
            $table->string('status', 30)->default('AKTIF');
            $table->integer('sys_idx')->default(0);
            $table->timestamps();
        });

        Schema::create('ulps', function (Blueprint $table): void {
            $table->string('id', 64)->primary();
            $table->string('code', 30)->nullable();
            $table->string('name');
            $table->text('address')->nullable();
            $table->string('manager')->nullable();
            $table->string('status', 30)->default('AKTIF');
            $table->integer('sys_idx')->default(0);
            $table->timestamps();
        });

        Schema::create('construction_rules', function (Blueprint $table): void {
            $table->string('network', 20)->primary();
            $table->string('tiang_label');
            $table->string('konstruksi_label');
            $table->string('conductor_label');
            $table->jsonb('tiang_list')->default('[]');
            $table->jsonb('konstruksi_list')->default('[]');
            $table->timestamps();
        });

        Schema::create('khs_prices', function (Blueprint $table): void {
            $table->string('item_id', 100)->primary();
            $table->double('price')->default(0);
            $table->timestamps();
        });

        Schema::create('khs_catalog_overrides', function (Blueprint $table): void {
            $table->string('id', 100)->primary();
            $table->string('paket', 40);
            $table->string('section', 100);
            $table->string('sub_section', 150)->default('');
            $table->string('no', 30)->default('');
            $table->string('kode', 64)->default('');
            $table->text('desc');
            $table->string('sat', 40)->default('');
            $table->double('harga_satuan')->default(0);
            $table->text('keterangan')->default('');
            $table->string('tahun_berlaku', 20)->nullable();
            $table->boolean('is_custom')->default(false);
            $table->boolean('is_active')->default(true);
            $table->string('updated_by')->nullable();
            $table->string('updated_at_label', 40)->nullable();
            $table->integer('sys_idx')->default(0);
            $table->timestamps();

            $table->index(['paket', 'section']);
        });

        Schema::create('material_code_mappings', function (Blueprint $table): void {
            $table->string('key', 100)->primary();
            $table->string('value', 100);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('material_code_mappings');
        Schema::dropIfExists('khs_catalog_overrides');
        Schema::dropIfExists('khs_prices');
        Schema::dropIfExists('construction_rules');
        Schema::dropIfExists('ulps');
        Schema::dropIfExists('penyulangs');
        Schema::dropIfExists('supervisors');
        Schema::dropIfExists('material_contract_items');
        Schema::dropIfExists('material_contracts');
        Schema::dropIfExists('contracts');
        Schema::dropIfExists('vendors');
    }
};
