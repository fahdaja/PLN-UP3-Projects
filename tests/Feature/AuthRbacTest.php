<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Auth\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthRbacTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_guest_is_redirected_to_login_from_dashboard(): void
    {
        $response = $this->get('/dashboard');
        $response->assertRedirect('/login');
    }

    public function test_user_can_login_and_receives_request_id_header(): void
    {
        $response = $this->post('/login', [
            'username' => 'superadmin',
            'password' => 'password',
        ]);

        $response->assertRedirect('/dashboard');
        $response->assertHeader('X-Request-Id');
        $this->assertAuthenticated();
    }

    public function test_vendor_cannot_access_master_data_page(): void
    {
        $vendor = User::query()->where('username', 'vendor.hilman')->firstOrFail();

        $response = $this->actingAs($vendor)->get('/master-data');
        $response->assertForbidden();
    }

    public function test_super_admin_can_access_dashboard_and_master_data(): void
    {
        $admin = User::query()->where('username', 'superadmin')->firstOrFail();

        $this->actingAs($admin)->get('/dashboard')->assertOk();
        $this->actingAs($admin)->get('/master-data')->assertOk();
    }

    public function test_health_endpoint_returns_module_status_and_request_id(): void
    {
        $response = $this->getJson('/health');

        $response->assertOk()
            ->assertHeader('X-Request-Id')
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('modules.database', 'up');
    }
}
