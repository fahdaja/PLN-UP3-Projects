<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table): void {
            $table->string('id', 64)->primary();
            $table->string('name');
            $table->string('username', 100)->unique();
            $table->string('email')->nullable();
            $table->string('password');
            $table->string('role', 50)->index();
            $table->string('vendor_id', 64)->nullable();
            $table->string('vendor_name')->nullable();
            $table->string('supervisor_id', 64)->nullable();
            $table->string('supervisor_name')->nullable();
            $table->string('nip', 50)->nullable();
            $table->string('unit')->nullable();
            $table->string('phone', 50)->nullable();
            $table->string('status', 30)->default('AKTIF');
            $table->boolean('must_change_pass')->default(false);
            $table->rememberToken();
            $table->timestamps();
        });

        Schema::create('password_reset_tokens', function (Blueprint $table): void {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $table): void {
            $table->string('id')->primary();
            $table->string('user_id', 64)->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sessions');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('users');
    }
};
