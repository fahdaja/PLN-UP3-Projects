<?php

declare(strict_types=1);

namespace App\Modules\MasterData\Actions;

use App\Modules\MasterData\Contracts\MasterDataReader;
use App\Modules\MasterData\Contracts\MasterDataWriter;
use App\Modules\MasterData\Exceptions\MasterDataException;
use Illuminate\Support\Facades\Log;

final class DeleteContractAction
{
    public function __construct(
        private readonly MasterDataReader $reader,
        private readonly MasterDataWriter $writer,
    ) {}

    public function execute(string $contractId, string $actorId): void
    {
        $activeCount = $this->reader->countActiveWorkOrdersForContract($contractId);
        if ($activeCount > 0) {
            throw MasterDataException::contractInUse($contractId, $activeCount);
        }

        $this->writer->deleteContract($contractId);

        Log::channel('masterdata')->info('Contract deleted', [
            'module' => 'MasterData',
            'action' => 'delete_contract',
            'contract_id' => $contractId,
            'user_id' => $actorId,
        ]);
    }
}
