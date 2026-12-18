<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sweepings', function (Blueprint $table): void {
            $table->string('id', 64)->primary();
            $table->string('nomor_sweeping', 100);
            $table->string('nama_pekerjaan');
            $table->string('no_spk', 100)->index();
            $table->string('tanggal', 40);
            $table->string('lokasi');
            $table->string('pelaksana');
            $table->string('status', 50)->index();
            $table->string('created_at_label', 40)->default('');
            $table->text('catatan')->nullable();
            $table->string('ttd_vendor_name')->nullable();
            $table->text('ttd_vendor_signature')->nullable();
            $table->string('ttd_pengawas_name')->nullable();
            $table->text('ttd_pengawas_signature')->nullable();
            $table->string('ttd_gudang_name')->nullable();
            $table->text('ttd_gudang_signature')->nullable();
            $table->string('ttd_asman_name')->nullable();
            $table->text('ttd_asman_signature')->nullable();
            $table->string('verified_at', 40)->nullable();
            $table->string('approved_at', 40)->nullable();
            $table->text('rejection_reason')->nullable();
            $table->string('rejected_by')->nullable();
            $table->string('rejected_at', 40)->nullable();
            $table->jsonb('wo_ids')->default('[]');
            $table->integer('sys_idx')->default(0);
            $table->timestamps();
        });

        Schema::create('sweeping_items', function (Blueprint $table): void {
            $table->string('sweeping_id', 64);
            $table->string('id', 64);
            $table->integer('idx')->default(0);
            $table->string('kode', 64)->nullable();
            $table->string('material');
            $table->double('vol_pengambilan')->default(0);
            $table->string('sat_pengambilan', 40)->default('');
            $table->string('no_tug9', 100)->nullable();
            $table->string('sj_number', 100)->nullable();
            $table->text('ket_pengambilan')->nullable();
            $table->double('vol_terpasang')->default(0);
            $table->string('sat_terpasang', 40)->default('');
            $table->text('ket_terpasang')->nullable();
            $table->double('vol_dikembalikan')->default(0);
            $table->string('sat_dikembalikan', 40)->default('');
            $table->string('no_tug10', 100)->nullable();
            $table->text('ket_dikembalikan')->nullable();

            $table->primary(['sweeping_id', 'id']);
            $table->foreign('sweeping_id')->references('id')->on('sweepings')->cascadeOnDelete();
        });

        Schema::create('audits', function (Blueprint $table): void {
            $table->id('seq');
            $table->string('time', 60)->index();
            $table->string('user');
            $table->string('role', 50)->nullable();
            $table->string('module', 40)->nullable()->index();
            $table->string('request_id', 64)->nullable()->index();
            $table->text('activity');
            $table->string('object', 120);
            $table->string('source', 80);
            $table->integer('sys_idx')->default(0);
            $table->timestamps();
        });

        Schema::create('slice_metas', function (Blueprint $table): void {
            $table->string('slice', 64)->primary();
            $table->integer('version')->default(1);
            $table->jsonb('recent_changes')->nullable();
            $table->string('updated_by')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('slice_metas');
        Schema::dropIfExists('audits');
        Schema::dropIfExists('sweeping_items');
        Schema::dropIfExists('sweepings');
    }
};
