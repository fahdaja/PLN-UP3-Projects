<?php

declare(strict_types=1);

namespace App\Modules\MasterData\Actions;

use App\Modules\MasterData\Contracts\MasterDataWriter;
use Illuminate\Support\Facades\Log;

final class CreateContractAction
{
    public function __construct(
        private readonly MasterDataWriter $writer,
    ) {}

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function execute(array $attributes, string $actorId): string
    {
        $id = $this->writer->createContract($attributes);

        Log::channel('masterdata')->info('Contract created', [
            'module' => 'MasterData',
            'action' => 'create_contract',
            'contract_id' => $id,
            'user_id' => $actorId,
        ]);

        return $id;
    }
}
