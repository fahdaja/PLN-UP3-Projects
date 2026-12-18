<?php

declare(strict_types=1);

namespace App\Support\Exceptions;

use RuntimeException;
use Throwable;

abstract class ModuleException extends RuntimeException
{
    /**
     * @param  array<string, mixed>  $context
     */
    public function __construct(
        public readonly string $module,
        public readonly string $errorCode,
        string $message,
        public readonly int $statusCode = 422,
        public readonly array $context = [],
        ?Throwable $previous = null,
    ) {
        parent::__construct($message, $statusCode, $previous);
    }

    /**
     * @return array<string, mixed>
     */
    public function toErrorPayload(?string $requestId = null): array
    {
        return [
            'module' => $this->module,
            'error_code' => $this->errorCode,
            'message' => $this->getMessage(),
            'request_id' => $requestId,
        ];
    }
}
