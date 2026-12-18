<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('work_orders', function (Blueprint $table): void {
            $table->string('id', 80)->primary();
            $table->string('customer_name');
            $table->string('idpel', 50)->default('');
            $table->string('category', 60);
            $table->string('vendor');
            $table->string('supervisor');
            $table->double('progress')->default(0);
            $table->string('status', 60)->index();
            $table->string('reservation_status', 60)->default('Belum Reservasi');

            $table->string('daya', 50)->nullable();
            $table->string('tarif', 50)->nullable();
            $table->string('location')->nullable();
            $table->text('address')->nullable();
            $table->string('gardu_induk')->nullable();
            $table->string('penyulang')->nullable();
            $table->string('gardu')->nullable();
            $table->string('ulp')->nullable();
            $table->string('tipe_pembangunan_gardu', 80)->nullable();
            $table->string('kapasitas_trafo', 50)->nullable();
            $table->string('jumlah_kabel_naik', 30)->nullable();

            $table->string('contract_id', 64)->nullable()->index();
            $table->string('spk_number')->nullable();
            $table->string('valid_from', 40)->nullable();
            $table->string('valid_to', 40)->nullable();
            $table->string('supervisor1')->nullable();
            $table->string('supervisor2')->nullable();
            $table->string('no_work_order', 100)->nullable()->unique();
            $table->string('narahubung')->nullable();
            $table->string('phone', 50)->nullable();

            $table->double('progress_material')->nullable();
            $table->double('progress_jasa')->nullable();
            $table->jsonb('milestones')->nullable();

            $table->string('approval_status', 40)->nullable()->index();
            $table->text('rejection_reason')->nullable();
            $table->string('approved_at', 40)->nullable();
            $table->string('submitted_to_asman_at', 40)->nullable();
            $table->string('applied_at', 40)->nullable();
            $table->string('daftung_id', 64)->nullable()->index();
            $table->string('survey_id', 64)->nullable()->index();

            $table->string('reservation_link')->nullable();
            $table->timestamp('reservation_expiry')->nullable();
            $table->string('reservation_number', 100)->nullable();
            $table->string('reservation_number_non_stock', 100)->nullable();
            $table->string('reservation_date', 40)->nullable();
            $table->text('reservation_notes')->nullable();
            $table->text('reservation_notes_non_stock')->nullable();

            $table->string('gi_number', 100)->nullable()->unique();
            $table->string('gi_status', 40)->nullable();
            $table->text('gi_catatan')->nullable();
            $table->string('gi_input_date', 40)->nullable();
            $table->string('gi_input_by')->nullable();

            $table->boolean('is_hold')->nullable();
            $table->text('hold_reason')->nullable();
            $table->jsonb('material_substitutions')->default('[]');

            $table->boolean('vendor_receipt_confirmed')->nullable();
            $table->string('vendor_receipt_date', 40)->nullable();
            $table->text('vendor_receipt_notes')->nullable();
            $table->boolean('vendor_realization_submitted')->nullable();
            $table->string('vendor_realization_date', 40)->nullable();
            $table->text('vendor_realization_notes')->nullable();

            $table->boolean('pengawas_realization_verified')->nullable();
            $table->string('pengawas_realization_verified_at', 40)->nullable();
            $table->string('pengawas_realization_verified_by')->nullable();
            $table->text('pengawas_realization_notes')->nullable();

            $table->string('surat_jalan_number', 100)->nullable();
            $table->string('surat_jalan_number_non_stock', 100)->nullable();
            $table->text('surat_jalan_photo')->nullable();
            $table->jsonb('surat_jalan_photos')->default('[]');
            $table->jsonb('surat_jalan_list')->default('[]');
            $table->string('surat_jalan_date', 40)->nullable();
            $table->jsonb('receipt_photos')->default('[]');

            $table->string('sj_verification_status', 40)->nullable();
            $table->string('sj_verified_at', 40)->nullable();
            $table->string('sj_verified_by')->nullable();
            $table->text('sj_verification_notes')->nullable();

            $table->string('slip_retur_number', 100)->nullable();
            $table->string('slip_retur_date', 40)->nullable();
            $table->jsonb('slip_retur_photos')->default('[]');
            $table->string('retur_gi_number', 100)->nullable()->unique();
            $table->string('retur_status', 40)->nullable();
            $table->string('retur_approved_at', 40)->nullable();
            $table->string('retur_approved_by')->nullable();
            $table->string('retur_rejected_at', 40)->nullable();
            $table->string('retur_rejected_by')->nullable();
            $table->text('retur_rejection_reason')->nullable();
            $table->text('retur_notes')->nullable();

            $table->jsonb('rab_custom_overrides')->default('{}');

            $table->string('approver_name')->nullable();
            $table->string('approver_role')->nullable();
            $table->text('approver_signature')->nullable();
            $table->string('creator_name')->nullable();
            $table->string('creator_role')->nullable();
            $table->text('creator_signature')->nullable();
            $table->text('catatan')->nullable();

            $table->jsonb('pending_jasa_items')->default('[]');
            $table->string('progress_status', 40)->nullable();
            $table->string('progress_submitted_at', 40)->nullable();
            $table->string('progress_submitted_by')->nullable();
            $table->text('progress_submitted_note')->nullable();
            $table->jsonb('progress_photos')->default('[]');
            $table->string('progress_verified_at', 40)->nullable();
            $table->string('progress_verified_by')->nullable();
            $table->text('progress_rejected_reason')->nullable();
            $table->jsonb('supervisor_history')->default('[]');

            $table->boolean('progress_jasa_locked')->nullable();
            $table->string('progress_locked_at', 40)->nullable();
            $table->string('progress_locked_by')->nullable();
            $table->string('status_before_closeout', 60)->nullable();

            $table->string('volume_edited_at', 40)->nullable();
            $table->string('volume_edited_by')->nullable();
            $table->integer('sys_idx')->default(0);
            $table->timestamps();
        });

        Schema::create('wo_materials', function (Blueprint $table): void {
            $table->string('wo_id', 80);
            $table->integer('idx');
            $table->string('material');
            $table->double('qty_reksis')->default(0);
            $table->double('qty_allocated')->default(0);
            $table->double('qty_reserved')->nullable();
            $table->double('qty_reserved_sap')->nullable();
            $table->double('qty_reserved_non_sap')->nullable();
            $table->double('qty_taken')->nullable();
            $table->double('qty_taken_sap')->nullable();
            $table->double('qty_taken_non_sap')->nullable();
            $table->boolean('is_taken')->nullable();
            $table->string('taken_at', 40)->nullable();
            $table->double('qty_installed')->nullable();
            $table->double('qty_returned')->nullable();
            $table->double('qty_returned_accepted')->nullable();
            $table->text('retur_condition_note')->nullable();
            $table->boolean('is_verified')->nullable();
            $table->text('verification_note')->nullable();
            $table->string('unit', 40)->default('');
            $table->string('kategori', 60)->nullable();
            $table->double('harga_satuan')->nullable();
            $table->string('kode', 64)->nullable();
            $table->boolean('is_replaced')->nullable();
            $table->string('original_material_name')->nullable();
            $table->text('replacement_reason')->nullable();
            $table->boolean('is_hold')->nullable();
            $table->text('hold_reason')->nullable();
            $table->text('vendor_notes')->nullable();
            $table->string('stock_type', 40)->nullable();

            $table->primary(['wo_id', 'idx']);
            $table->foreign('wo_id')->references('id')->on('work_orders')->cascadeOnDelete();
        });

        Schema::create('wo_jasa', function (Blueprint $table): void {
            $table->string('wo_id', 80);
            $table->integer('idx');
            $table->string('id', 64)->nullable();
            $table->string('kode', 64)->nullable();
            $table->text('deskripsi');
            $table->string('sub_kategori', 100)->nullable();
            $table->double('qty_target')->default(0);
            $table->double('qty_realisasi')->default(0);
            $table->string('unit', 40)->default('');
            $table->double('harga_satuan')->nullable();
            $table->double('bobot_persen')->nullable();
            $table->double('progres_persen')->nullable();
            $table->text('catatan')->nullable();
            $table->text('kendala')->nullable();
            $table->text('evidence_photo')->nullable();
            $table->text('evidence_caption')->nullable();

            $table->primary(['wo_id', 'idx']);
            $table->foreign('wo_id')->references('id')->on('work_orders')->cascadeOnDelete();
        });

        Schema::create('reservation_transactions', function (Blueprint $table): void {
            $table->string('id', 64)->primary();
            $table->string('wo_id', 80)->index();
            $table->string('no_work_order', 100);
            $table->string('date', 40);
            $table->string('supervisor_name');
            $table->string('vendor_name');
            $table->string('customer_name');
            $table->string('category', 60);
            $table->string('reservation_number_stock', 100)->nullable();
            $table->string('reservation_number_non_stock', 100)->nullable();
            $table->text('notes')->nullable();
            $table->jsonb('items')->default('[]');
            $table->integer('sys_idx')->default(0);
            $table->timestamps();
        });

        Schema::create('vendor_pickup_transactions', function (Blueprint $table): void {
            $table->string('id', 64)->primary();
            $table->string('wo_id', 80)->index();
            $table->string('no_work_order', 100);
            $table->string('date', 40);
            $table->string('vendor_name');
            $table->string('supervisor_name');
            $table->string('customer_name');
            $table->string('surat_jalan_number', 100);
            $table->string('reservation_number', 100)->nullable();
            $table->string('gi_number', 100)->nullable()->unique();
            $table->jsonb('surat_jalan_photos')->default('[]');
            $table->text('notes')->nullable();
            $table->jsonb('items')->default('[]');
            $table->string('status', 40)->nullable();
            $table->string('verified_at', 40)->nullable();
            $table->string('verified_by')->nullable();
            $table->text('verification_notes')->nullable();
            $table->integer('sys_idx')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vendor_pickup_transactions');
        Schema::dropIfExists('reservation_transactions');
        Schema::dropIfExists('wo_jasa');
        Schema::dropIfExists('wo_materials');
        Schema::dropIfExists('work_orders');
    }
};
