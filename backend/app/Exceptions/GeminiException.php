<?php

namespace App\Exceptions;

use RuntimeException;
use Throwable;

class GeminiException extends RuntimeException
{
    public function __construct(
        string $message = 'Terjadi kesalahan saat berkomunikasi dengan layanan Gemini AI.',
        public readonly int $statusCode = 502,
        ?Throwable $previous = null,
    ) {
        parent::__construct($message, 0, $previous);
    }
}
