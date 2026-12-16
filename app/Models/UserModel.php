<?php

namespace App\Models;

use CodeIgniter\Model;

class UserModel extends Model
{
    protected $table         = 'users';
    protected $allowedFields = ['nama', 'email', 'password_hash', 'role_id', 'aktif'];
    protected array $casts   = ['id' => 'int', 'role_id' => 'int', 'aktif' => 'int', 'master' => 'int', 'akses' => 'json-array'];

    /**
     * User yang sedang login. Dibaca ulang dari database di setiap request, jadi akun yang
     * dinonaktifkan, diganti role atau hak aksesnya, atau diganti password langsung kehilangan akses lamanya.
     */
    public function sekarang(): ?array
    {
        $sesi = session('user');
        $user = $sesi ? $this->denganRole()->where('aktif', 1)->find($sesi['id']) : null;

        return $user && hash_equals($this->cap($user), $sesi['cap']) ? $user : null;
    }

    /** Menambahkan kolom role (nama), master, dan akses. */
    public function denganRole(): static
    {
        return $this->select('users.*, roles.nama AS role, roles.master, roles.akses')->join('roles', 'roles.id = users.role_id');
    }

    public function masuk(array $user): void
    {
        session()->regenerate(true);
        session()->set('user', ['id' => $user['id'], 'cap' => $this->cap($user)]);
    }

    private function cap(array $user): string
    {
        return hash('sha256', $user['password_hash']);
    }
}
