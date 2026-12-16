<?php

namespace App\Controllers;

use App\Models\RoleModel;
use App\Models\UserModel;

class Auth extends BaseController
{
    /** Data sesi untuk tampilan. user = null berarti guest. */
    public static function data(): array
    {
        $user = model(UserModel::class)->sekarang();

        return [
            'user'  => $user ? ['id' => $user['id'], 'nama' => $user['nama'], 'email' => $user['email'], 'role' => $user['role']] : null,
            'akses' => RoleModel::akses($user),
            'csrf'  => csrf_hash(),
        ];
    }

    public function sesi()
    {
        return $this->response->setJSON(self::data());
    }

    public function login()
    {
        $p     = $this->masukan(['email', 'password']);
        $email = strtolower($p['email']);

        // Dihitung per IP + email, jadi percobaan orang lain tidak mengunci akun pemiliknya.
        $kunci     = 'login_' . sha1($this->request->getIPAddress() . $email);
        $throttler = service('throttler');
        if (! $throttler->check($kunci, 5, 5 * MINUTE)) {
            return $this->galat(429, 'Terlalu banyak percobaan gagal. Coba lagi dalam ' . $throttler->getTokenTime() . ' detik.');
        }

        $model = model(UserModel::class);
        $user  = $model->where('email', $email)->where('aktif', 1)->first();
        // Hash pengganti menyamakan waktu respons, jadi email terdaftar tidak bisa ditebak.
        $hash = $user['password_hash'] ?? '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';
        if (! password_verify($p['password'], $hash) || ! $user) {
            return $this->galat(422, 'Email atau password salah.');
        }

        $throttler->remove($kunci);
        $model->masuk($user);

        return $this->sesi();
    }

    public function logout()
    {
        session()->remove('user');
        session()->regenerate(true);

        return $this->sesi();
    }

    public function password()
    {
        $p = $this->masukan(['password_lama', 'password']);
        if (! $this->validateData($p, ['password' => Users::ATURAN_PASSWORD])) {
            return $this->galatValidasi();
        }

        $model = model(UserModel::class);
        $user  = $model->sekarang();
        if (! password_verify($p['password_lama'], $user['password_hash'])) {
            return $this->galat(422, 'Password lama salah.');
        }

        $model->update($user['id'], ['password_hash' => password_hash($p['password'], PASSWORD_DEFAULT)]);
        $model->masuk($model->find($user['id']));

        return $this->sesi();
    }
}
