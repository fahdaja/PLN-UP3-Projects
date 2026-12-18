<?php

declare(strict_types=1);

namespace App\Modules\Audit\Models;

use Illuminate\Database\Eloquent\Model;

class Audit extends Model
{
    protected $table = 'audits';

    protected $primaryKey = 'seq';

    /** @var list<string> */
    protected $fillable = [
        'time', 'user', 'role', 'module', 'request_id', 'activity', 'object', 'source', 'sys_idx',
    ];
}
