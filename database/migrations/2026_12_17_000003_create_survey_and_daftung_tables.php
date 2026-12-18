<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('surveys', function (Blueprint $table): void {
            $table->string('id', 64)->primary();
            $table->string('customer_name');
            $table->string('nama_dasar')->nullable();
            $table->integer('jumlah_unit')->nullable();
            $table->string('daya_per_unit', 50)->nullable();
            $table->string('idpel', 50)->nullable()->index();
            $table->string('job_type', 100);
            $table->string('status', 60)->index();
            $table->string('created_at_label', 40)->default('');

            $table->string('location');
            $table->text('address')->nullable();
            $table->double('latitude')->nullable();
            $table->double('longitude')->nullable();
            $table->string('coord_str', 80)->nullable();
            $table->string('kampung')->nullable();
            $table->string('desa')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('kabupaten')->nullable();
            $table->string('officer_name')->nullable();

            $table->string('daya_lama', 50)->nullable();
            $table->string('tarif_lama', 50)->nullable();
            $table->string('daya_baru', 50)->nullable();
            $table->string('tarif_baru', 50)->nullable();
            $table->string('daya', 50)->nullable();
            $table->string('tarif', 50)->nullable();

            $table->string('gardu_induk')->nullable();
            $table->string('penyulang')->nullable();
            $table->string('gardu')->nullable();
            $table->string('ulp')->nullable();
            $table->string('perluasan_jtm', 50)->nullable();
            $table->string('tipe_pembangunan_gardu', 80)->nullable();
            $table->string('tipe_gardu', 80)->nullable();
            $table->string('kapasitas_trafo', 50)->nullable();
            $table->string('jumlah_kabel_naik', 30)->nullable();
            $table->string('perluasan_jtr', 50)->nullable();
            $table->string('trafo_lama', 50)->nullable();
            $table->string('trafo_baru', 50)->nullable();
            $table->string('jenis_pekerjaan_gardu', 80)->nullable();
            $table->string('jumlah_kubikel_lbs', 30)->nullable();

            $table->string('payment_status', 50)->nullable();
            $table->string('payment_date', 40)->nullable();
            $table->boolean('nidi')->nullable();
            $table->boolean('slo')->nullable();
            $table->string('original_customer_name')->nullable();
            $table->boolean('is_name_changed')->nullable();
            $table->text('revisi_reason')->nullable();
            $table->string('revisi_requested_at', 40)->nullable();
            $table->string('revisi_requested_by')->nullable();

            $table->boolean('is_offline_draft')->nullable();
            $table->string('offline_created_at', 40)->nullable();
            $table->string('synced_at', 40)->nullable();

            $table->jsonb('location_photos')->default('[]');
            $table->jsonb('rab_custom_overrides')->default('{}');
            $table->integer('sys_idx')->default(0);
            $table->timestamps();
        });

        Schema::create('survey_poles', function (Blueprint $table): void {
            $table->string('survey_id', 64);
            $table->string('id', 64);
            $table->integer('idx')->default(0);
            $table->string('name');
            $table->string('std');
            $table->string('network_type', 20)->nullable();
            $table->string('pole_status', 50)->nullable();
            $table->string('pole_type', 50)->nullable();
            $table->string('tm_construction')->nullable();
            $table->string('tr_construction')->nullable();
            $table->string('a3cs', 50)->nullable();
            $table->string('lv_twisted', 50)->nullable();
            $table->double('conductor_length')->nullable();
            $table->integer('qty')->default(1);
            $table->string('coord_str', 80)->default('');
            $table->double('lat')->nullable();
            $table->double('lng')->nullable();
            $table->text('note')->default('');
            $table->text('photo')->nullable();
            $table->jsonb('material_overrides')->default('{}');

            $table->primary(['survey_id', 'id']);
            $table->foreign('survey_id')->references('id')->on('surveys')->cascadeOnDelete();
        });

        Schema::create('daftungs', function (Blueprint $table): void {
            $table->string('id', 64)->primary();
            $table->string('idpel', 50)->default('');
            $table->string('customer_name');
            $table->string('source', 60);
            $table->string('wo_issued', 60);
            $table->boolean('nidi')->default(false);
            $table->boolean('slo')->default(false);
            $table->string('status', 60)->index();
            $table->string('survey_id', 64)->nullable()->index();
            $table->text('rejection_reason')->nullable();
            $table->string('daya', 50)->nullable();
            $table->string('tarif', 50)->nullable();
            $table->string('ulp')->nullable();
            $table->string('location')->nullable();
            $table->integer('sys_idx')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('daftungs');
        Schema::dropIfExists('survey_poles');
        Schema::dropIfExists('surveys');
    }
};
