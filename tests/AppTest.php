<?php

use App\Models\KajianModel;
use App\Models\RoleModel;
use App\Models\UserModel;
use CodeIgniter\Test\CIUnitTestCase;
use CodeIgniter\Test\FeatureTestTrait;
use CodeIgniter\Test\TestResponse;
use PHPUnit\Framework\Attributes\DataProvider;

/** @internal */
final class AppTest extends CIUnitTestCase
{
    use FeatureTestTrait;

    private const KAJIAN = ['tahun' => '2024', 'pelabuhan' => 'Merak', 'cabang' => 'Merak', 'program' => 'Uji',
        'penyusun' => 'Internal', 'hasil' => 'Layak', 'investasi' => 'Rp 1.250.000.000,50', 'irr' => '13,25'];

    private array $id = [];
    private array $login = [];

    protected function setUp(): void
    {
        parent::setUp();
        $db = db_connect();
        $db->query('DROP TABLE IF EXISTS kajian, users, roles');
        $sql = preg_replace('/^--.*$/m', '', file_get_contents(ROOTPATH . 'database/schema.sql'));
        foreach (array_filter(array_map('trim', explode(';', $sql))) as $perintah) {
            $db->query($perintah);
        }
        \Config\Database::seeder()->call('App\Database\Seeds\RoleSeeder');
        foreach (['admin' => 1, 'editor' => 2] as $role => $roleId) {
            $this->id[$role] = model(UserModel::class)->insert(['nama' => $role, 'email' => "{$role}@kajian.test",
                'password_hash' => password_hash('rahasia123', PASSWORD_BCRYPT, ['cost' => 4]), 'role_id' => $roleId]);
        }
        cache()->clean();
    }

    private function sebagai(?string $role): void
    {
        $user        = $role ? model(UserModel::class)->find($this->id[$role]) : null;
        $this->login = $user ? ['user' => ['id' => $user['id'], 'cap' => hash('sha256', $user['password_hash'])]] : [];
    }

    private function kirim(string $metode, string $url, array $data = []): TestResponse
    {
        $_SESSION = [];
        service('security')->generateHash();

        return $this->withSession($this->login + ['csrf_test_name' => service('security')->getHash()])
            ->withHeaders(['X-CSRF-TOKEN' => service('security')->getHash(), 'X-Requested-With' => 'XMLHttpRequest'])
            ->withBodyFormat('json')->call($metode, $url, $data);
    }

    private function json(TestResponse $r): array
    {
        return json_decode($r->getJSON(), true);
    }

    public function testSeederMemuatSemuaDataExcel(): void
    {
        $seeder = \Config\Database::seeder();
        $seeder->call('App\Database\Seeds\KajianSeeder');
        $seeder->call('App\Database\Seeds\KajianSeeder');

        $pelabuhan = $this->json($this->kirim('GET', 'api/kajian/pelabuhan'));
        $this->assertCount(84, $pelabuhan);
        $this->assertSame(84, $pelabuhan[83]['no']);
        $this->assertSame('Jangkar', $pelabuhan[0]['pelabuhan']);
        $this->assertNull($pelabuhan[0]['investasi']);
        $this->assertCount(23, $this->json($this->kirim('GET', 'api/kajian/kapal')));
    }

    public function testGuestHanyaBisaMelihat(): void
    {
        $this->kirim('GET', '/')->assertStatus(200);
        $this->kirim('GET', 'api/kajian/kapal')->assertStatus(200);
        foreach ([['POST', 'api/kajian/kapal'], ['PUT', 'api/kajian/kapal/1'], ['DELETE', 'api/kajian/kapal/1'],
            ['GET', 'api/roles'], ['POST', 'api/roles'], ['PUT', 'api/roles/2'], ['DELETE', 'api/roles/2'], ['GET', 'api/users/role'],
            ['GET', 'api/users'], ['POST', 'api/users'], ['PUT', 'api/users/1'], ['DELETE', 'api/users/1'],
            ['POST', 'api/password']] as [$metode, $url]) {
            $this->kirim($metode, $url)->assertStatus(401);
        }
    }

    public function testEditorMengelolaKajianTapiBukanUser(): void
    {
        $this->sebagai('editor');
        $rows = $this->json($this->kirim('POST', 'api/kajian/pelabuhan', self::KAJIAN));
        $this->assertSame(1250000000.5, (float) $rows[0]['investasi']);
        $this->assertSame(13.25, $rows[0]['irr']);

        $this->kirim('DELETE', 'api/kajian/kapal/' . $rows[0]['id'])->assertStatus(404); // jenis lain
        $url = 'api/kajian/pelabuhan/' . $rows[0]['id'];
        $this->kirim('PUT', $url, ['hasil' => '', 'cabang' => '', 'program' => 'Baru'] + self::KAJIAN)->assertStatus(200);
        $this->assertNull(model(KajianModel::class)->find($rows[0]['id'])['cabang']);
        $this->kirim('DELETE', $url)->assertStatus(200);
        $this->kirim('DELETE', $url)->assertStatus(404);

        $this->kirim('GET', 'api/users')->assertStatus(403);
        $this->kirim('PUT', 'api/users/' . $this->id['editor'], ['role_id' => '1'])->assertStatus(403);
        $this->kirim('GET', 'api/roles')->assertStatus(403);
    }

    public function testKajianTidakValidDitolak(): void
    {
        $this->sebagai('editor');
        foreach ([['link' => 'javascript:alert(1)'], ['tahun' => '24'], ['npv' => 'abc'], ['hasil' => ''],
            ['cabang' => ''], ['program' => ['x']], ['investasi' => '9999999999999999999']] as $salah) {
            $this->kirim('POST', 'api/kajian/pelabuhan', $salah + self::KAJIAN)->assertStatus(422);
        }
        $this->assertSame(0, model(KajianModel::class)->countAllResults());
    }

    public function testAdminMengelolaUser(): void
    {
        $this->sebagai('admin');
        $baru = ['nama' => 'Baru', 'email' => 'Baru@Kajian.test', 'role_id' => '2', 'aktif' => '1', 'password' => 'rahasia123'];
        $r    = $this->kirim('POST', 'api/users', $baru);
        $r->assertStatus(200);
        $this->assertStringNotContainsString('password', $r->getJSON());
        $this->kirim('POST', 'api/users', $baru)->assertStatus(422); // email dobel
        foreach (['', '0', '99', 'x'] as $role) {
            $this->kirim('POST', 'api/users', ['email' => 'y@kajian.test', 'role_id' => $role] + $baru)->assertStatus(422);
        }
        $this->kirim('POST', 'api/users', ['email' => 'x@kajian.test', 'password' => 'pendek'] + $baru)->assertStatus(422);

        $diri = 'api/users/' . $this->id['admin'];
        $data = ['nama' => 'Admin', 'email' => 'admin@kajian.test', 'role_id' => '1', 'aktif' => '1'];
        $this->kirim('PUT', $diri, $data)->assertStatus(200);
        $this->kirim('PUT', $diri, ['role_id' => '2'] + $data)->assertStatus(422);
        $this->kirim('PUT', $diri, ['aktif' => '0'] + $data)->assertStatus(422);
        $this->kirim('DELETE', $diri)->assertStatus(422);
        $this->kirim('DELETE', 'api/users/' . $this->id['editor'])->assertStatus(200);
    }

    public function testCrudRoleDanAksesLangsungBerlaku(): void
    {
        $this->sebagai('admin');
        $role = ['nama' => 'Input Kapal', 'keterangan' => '', 'akses' => ['kapal.tambah', 'ngawur.hapus', ['x']]];
        $this->kirim('POST', 'api/roles', $role)->assertStatus(200);
        $this->kirim('POST', 'api/roles', $role)->assertStatus(422); // nama dobel
        $this->kirim('POST', 'api/roles', ['nama' => ''] + $role)->assertStatus(422);
        $this->assertSame(['kapal.lihat', 'kapal.tambah'], model(RoleModel::class)->find(3)['akses']);

        model(UserModel::class)->update($this->id['editor'], ['role_id' => 3]);
        $this->kirim('DELETE', 'api/roles/3')->assertStatus(422); // masih dipakai
        $this->kirim('DELETE', 'api/roles/2')->assertStatus(200);

        $this->sebagai('editor');
        $this->kirim('GET', 'api/kajian/pelabuhan')->assertStatus(403);
        $id = $this->json($this->kirim('POST', 'api/kajian/kapal', self::KAJIAN))[0]['id'];
        $this->kirim('PUT', "api/kajian/kapal/{$id}", self::KAJIAN)->assertStatus(403);
        $this->kirim('DELETE', "api/kajian/kapal/{$id}")->assertStatus(403);

        $this->sebagai('admin');
        $this->kirim('PUT', 'api/roles/3', ['akses' => ['kapal.hapus']] + $role)->assertStatus(200);
        $this->sebagai('editor');
        $this->kirim('POST', 'api/kajian/kapal', self::KAJIAN)->assertStatus(403);
        $this->kirim('DELETE', "api/kajian/kapal/{$id}")->assertStatus(200);
    }

    public function testRoleMasterTerkunci(): void
    {
        $this->sebagai('admin');
        $this->kirim('PUT', 'api/roles/1', ['nama' => 'X', 'akses' => []])->assertStatus(422);
        $this->kirim('DELETE', 'api/roles/1')->assertStatus(422);
    }

    /** Pengelola user tanpa akses penuh tidak boleh menaikkan akses sendiri atau mengambil alih akun lain. */
    public function testTidakBisaMenaikkanAksesSendiri(): void
    {
        $akses = ['users.lihat', 'users.tambah', 'users.ubah', 'users.hapus', 'roles.lihat', 'roles.tambah', 'roles.ubah', 'roles.hapus'];
        $saya  = model(RoleModel::class)->insert(['nama' => 'Pengelola', 'akses' => $akses]);
        model(UserModel::class)->update($this->id['editor'], ['role_id' => $saya]);
        $this->sebagai('editor');

        $user = ['nama' => 'X', 'email' => 'x@kajian.test', 'aktif' => '1', 'password' => 'rahasia123'];
        $this->kirim('POST', 'api/users', ['role_id' => '1'] + $user)->assertStatus(422);
        $this->kirim('POST', 'api/users', ['role_id' => '2'] + $user)->assertStatus(422);
        $this->kirim('POST', 'api/users', ['role_id' => (string) $saya] + $user)->assertStatus(200);
        $this->kirim('PUT', 'api/users/' . $this->id['admin'], ['role_id' => (string) $saya] + $user)->assertStatus(422);
        $this->kirim('DELETE', 'api/users/' . $this->id['admin'])->assertStatus(422);

        $this->kirim('POST', 'api/roles', ['nama' => 'Y', 'akses' => ['kapal.hapus']])->assertStatus(422);
        $this->kirim('PUT', "api/roles/{$saya}", ['nama' => 'Y', 'akses' => [...$akses, 'kapal.lihat']])->assertStatus(422);
        $this->kirim('PUT', 'api/roles/2', ['nama' => 'Y', 'akses' => []])->assertStatus(422);
        $this->kirim('DELETE', 'api/roles/2')->assertStatus(422);
        $this->assertSame([$saya], array_column($this->json($this->kirim('GET', 'api/users/role')), 'id'));
    }

    public function testUserNonaktifAtauGantiPasswordLangsungKehilanganAkses(): void
    {
        $this->sebagai('editor');
        $this->kirim('POST', 'api/kajian/pelabuhan', self::KAJIAN)->assertStatus(200);
        model(UserModel::class)->update($this->id['editor'], ['password_hash' => password_hash('lainnya123', PASSWORD_BCRYPT, ['cost' => 4])]);
        $this->kirim('POST', 'api/kajian/pelabuhan', self::KAJIAN)->assertStatus(401);

        $this->sebagai('editor');
        model(UserModel::class)->update($this->id['editor'], ['aktif' => 0]);
        $this->kirim('POST', 'api/kajian/pelabuhan', self::KAJIAN)->assertStatus(401);
        $this->kirim('POST', 'api/login', ['email' => 'editor@kajian.test', 'password' => 'lainnya123'])->assertStatus(422);
    }

    public function testLoginDanBatasPercobaan(): void
    {
        $benar = ['email' => 'ADMIN@kajian.test', 'password' => 'rahasia123'];
        $this->assertSame('Administrator', $this->json($this->kirim('POST', 'api/login', $benar))['user']['role']);
        for ($i = 0; $i < 5; $i++) {
            $this->kirim('POST', 'api/login', ['password' => 'salah'] + $benar)->assertStatus(422);
        }
        $this->kirim('POST', 'api/login', $benar)->assertStatus(429);
        $this->kirim('POST', 'api/login', ['email' => 'editor@kajian.test'] + $benar)->assertStatus(200);
    }

    public function testGantiPassword(): void
    {
        $this->sebagai('editor');
        $this->kirim('POST', 'api/password', ['password_lama' => 'salah', 'password' => 'barubaru1'])->assertStatus(422);
        $this->kirim('POST', 'api/password', ['password_lama' => 'rahasia123', 'password' => 'barubaru1'])->assertStatus(200);
        $this->assertTrue(password_verify('barubaru1', model(UserModel::class)->find($this->id['editor'])['password_hash']));
    }

    #[DataProvider('angka')]
    public function testAngka(string $teks, ?string $hasil, bool $persen = false): void
    {
        $this->assertSame($hasil, KajianModel::angka($teks, $persen));
    }

    public static function angka(): iterable
    {
        yield ['', null];
        yield ['0', '0'];
        yield ['Rp 1.234.567,89', '1234567.89'];
        yield ['1,234,567.89', '1234567.89'];
        yield ['-250.000', '-250000'];
        yield ['12,5', '12.5'];
        yield ['12.5', '12.5'];
        yield ['9.125%', '9.125', true];
        yield ['150', '150', true];
        yield ['abc', 'abc'];
    }
}
