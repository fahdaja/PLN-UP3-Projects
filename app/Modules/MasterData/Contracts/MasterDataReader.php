<?php

declare(strict_types=1);

namespace App\Modules\MasterData\Contracts;

interface MasterDataReader
{
    /**
     * @return array<string, mixed>
     */
    public function getOverviewPayload(): array;

    public function countActiveWorkOrdersForContract(string $contractId): int;
}
