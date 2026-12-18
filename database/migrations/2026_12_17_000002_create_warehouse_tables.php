<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stocks', function (Blueprint $table): void {
            $table->string('code', 64)->primary();
            $table->string('name');
            $table->string('category', 60)->index();
            $table->double('qty_fisik')->default(0);
            $table->double('qty_sap')->nullable();
            $table->double('qty_mrwi')->nullable();
            $table->double('qty_alokasi')->default(0);
            $table->double('qty_sisa')->default(0);
            $table->string('unit', 40);
            $table->string('status', 30)->default('Aman');
            $table->string('last_updated_at', 40)->nullable();
            $table->integer('sys_idx')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stocks');
    }
};
