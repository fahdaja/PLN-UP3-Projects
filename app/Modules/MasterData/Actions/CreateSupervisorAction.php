<?php

declare(strict_types=1);

namespace App\Modules\MasterData\Actions;

use App\Modules\MasterData\Contracts\MasterDataWriter;
use Illuminate\Support\Facades\Log;

final class CreateSupervisorAction
{
    public function __construct(
        private readonly MasterDataWriter $writer,
    ) {}

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function execute(array $attributes, string $actorId): string
    {
        $id = $this->writer->createSupervisor($attributes);

        Log::channel('masterdata')->info('Supervisor created', [
            'module' => 'MasterData',
            'action' => 'create_supervisor',
            'supervisor_id' => $id,
            'user_id' => $actorId,
        ]);

        return $id;
    }
}
