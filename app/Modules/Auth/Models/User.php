<?php

declare(strict_types=1);

namespace App\Modules\Auth\Models;

use App\Support\Enums\Role;
use App\Support\Permissions;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

/**
 * @property string $id
 * @property string $name
 * @property string $username
 * @property string|null $email
 * @property string $password
 * @property string $role
 * @property string|null $vendor_id
 * @property string|null $vendor_name
 * @property string|null $supervisor_id
 * @property string|null $supervisor_name
 * @property string|null $nip
 * @property string|null $unit
 * @property string|null $phone
 * @property string $status
 * @property bool $must_change_pass
 */
class User extends Authenticatable
{
    use Notifiable;

    protected $table = 'users';

    public $incrementing = false;

    protected $keyType = 'string';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'id',
        'name',
        'username',
        'email',
        'password',
        'role',
        'vendor_id',
        'vendor_name',
        'supervisor_id',
        'supervisor_name',
        'nip',
        'unit',
        'phone',
        'status',
        'must_change_pass',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'must_change_pass' => 'boolean',
        ];
    }

    public function roleEnum(): Role
    {
        return Role::from($this->role);
    }

    public function isActive(): bool
    {
        return strtoupper($this->status) === 'AKTIF';
    }

    public function canAccessPage(string $pageId): bool
    {
        return Permissions::canAccessPage($this->roleEnum(), $pageId);
    }
}
