<?php

declare(strict_types=1);

namespace App\Modules\Auth\DTO;

use App\Modules\Auth\Models\User;

final readonly class AuthenticatedUserDto
{
    public function __construct(
        public string $id,
        public string $name,
        public string $username,
        public string $role,
        public ?string $unit,
        public ?string $nip,
        public ?string $vendorId,
        public ?string $vendorName,
        public ?string $supervisorId,
        public ?string $supervisorName,
        public string $status,
    ) {}

    public static function fromModel(User $user): self
    {
        return new self(
            id: $user->id,
            name: $user->name,
            username: $user->username,
            role: $user->role,
            unit: $user->unit,
            nip: $user->nip,
            vendorId: $user->vendor_id,
            vendorName: $user->vendor_name,
            supervisorId: $user->supervisor_id,
            supervisorName: $user->supervisor_name,
            status: $user->status,
        );
    }

    /**
     * @return array<string, string|null>
     */
    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'username' => $this->username,
            'role' => $this->role,
            'unit' => $this->unit,
            'nip' => $this->nip,
            'vendorId' => $this->vendorId,
            'vendorName' => $this->vendorName,
            'supervisorId' => $this->supervisorId,
            'supervisorName' => $this->supervisorName,
            'status' => $this->status,
        ];
    }
}
