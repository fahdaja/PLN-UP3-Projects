<?php

declare(strict_types=1);

namespace App\Modules\MasterData\Contracts;

interface MasterDataWriter
{
    /**
     * @param  array<string, mixed>  $attributes
     */
    public function createContract(array $attributes): string;

    public function deleteContract(string $contractId): void;

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function createSupervisor(array $attributes): string;

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function createUlp(array $attributes): string;

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function createPenyulang(array $attributes): string;
}
