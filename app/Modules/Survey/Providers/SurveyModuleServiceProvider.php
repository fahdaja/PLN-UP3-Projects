<?php

declare(strict_types=1);

namespace App\Modules\Survey\Providers;

use App\Modules\Survey\Services\Calculators\Paket1RabCalculator;
use App\Modules\Survey\Services\Calculators\Paket2RabCalculator;
use App\Modules\Survey\Services\Calculators\TiangRabCalculator;
use App\Modules\Survey\Services\RabCalculatorRegistry;
use App\Support\Providers\ModuleServiceProvider;

final class SurveyModuleServiceProvider extends ModuleServiceProvider
{
    protected function moduleName(): string
    {
        return 'Survey';
    }

    protected function routeFile(): string
    {
        return __DIR__.'/../routes.php';
    }

    protected function registerBindings(): void
    {
        $this->app->singleton(RabCalculatorRegistry::class, static fn (): RabCalculatorRegistry => new RabCalculatorRegistry([
            new Paket1RabCalculator,
            new Paket2RabCalculator,
            new TiangRabCalculator,
        ]));
    }
}
