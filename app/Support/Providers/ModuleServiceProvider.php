<?php

declare(strict_types=1);

namespace App\Support\Providers;

use Illuminate\Support\ServiceProvider;

abstract class ModuleServiceProvider extends ServiceProvider
{
    abstract protected function moduleName(): string;

    protected function routeFile(): ?string
    {
        return null;
    }

    public function register(): void
    {
        $this->registerLogChannel();
        $this->registerBindings();
    }

    public function boot(): void
    {
        $routeFile = $this->routeFile();
        if ($routeFile !== null && is_file($routeFile)) {
            $this->loadRoutesFrom($routeFile);
        }

        $this->bootModule();
    }

    protected function registerBindings(): void {}

    protected function bootModule(): void {}

    private function registerLogChannel(): void
    {
        $module = strtolower($this->moduleName());
        $config = $this->app->make('config');
        $channelKey = "logging.channels.{$module}";

        if ($config->get($channelKey) === null) {
            $config->set($channelKey, [
                'driver' => 'daily',
                'path' => storage_path("logs/{$module}.log"),
                'level' => env('LOG_LEVEL', 'debug'),
                'days' => 14,
            ]);
        }
    }
}
