<?php

namespace App\Controllers;

use App\Models\RoleModel;
use App\Models\UserModel;

class Users extends BaseController
{
    // Maksimal 72 karena bcrypt mengabaikan byte setelahnya.
    public const ATURAN_PASSWORD = ['label' => 'Password', 'rules' => 'required|min_length[8]|max_length[72]'];

    public function index()
    {
        $model = model(UserModel::class);
        $aktor = $model->sekarang();

        return $this->response->setJSON(array_map(static fn ($u) => [
            'id'       => $u['id'],
            'nama'     => $u['nama'],
            'email'    => $u['email'],
            'role_id'  => $u['role_id'],
            'role'     => $u['role'],
            'aktif'    => $u['aktif'],
            'terkunci' => ! RoleModel::bolehAtur($aktor, $u),
        ], $model->denganRole()->orderBy('users.nama')->findAll()));
    }

    /** Role yang boleh diberikan oleh user yang sedang login. */
    public function role()
    {
        $aktor = model(UserModel::class)->sekarang();
        $roles = model(RoleModel::class)->orderBy('master', 'DESC')->orderBy('nama')->findAll();
        $roles = array_filter($roles, static fn ($r) => RoleModel::bolehAtur($aktor, $r));

        return $this->response->setJSON(array_map(
            static fn ($r) => ['id' => $r['id'], 'nama' => $r['nama']],
            array_values($roles),
        ));
    }

    public function create()
    {
        return $this->simpan();
    }

    public function update(int $id)
    {
        return $this->tolak($id) ?? $this->simpan($id);
    }

    public function delete(int $id)
    {
        $model = model(UserModel::class);
        if ($model->sekarang()['id'] === $id) {
            return $this->galat(422, 'Anda tidak bisa menghapus akun sendiri.');
        }
        if ($galat = $this->tolak($id)) {
            return $galat;
        }
        $model->delete($id);

        return $this->index();
    }

    /** Galat jika user tidak ada atau aksesnya melebihi user yang sedang login, null jika boleh. */
    private function tolak(int $id)
    {
        $model = model(UserModel::class);
        $aktor = $model->sekarang();
        $user  = $model->denganRole()->find($id);
        if (! $user) {
            return $this->galat(404, 'User tidak ditemukan.');
        }

        return RoleModel::bolehAtur($aktor, $user)
            ? null : $this->galat(422, 'User ini punya akses yang tidak Anda miliki.');
    }

    private function simpan(int $id = 0)
    {
        $p          = $this->masukan(['nama', 'email', 'role_id', 'aktif', 'password']);
        $p['email'] = strtolower($p['email']);
        $aturan     = [
            'nama'    => ['label' => 'Nama', 'rules' => 'required|max_length[100]'],
            'email'   => ['label' => 'Email', 'rules' => "required|max_length[190]|valid_email|is_unique[users.email,id,{$id}]"],
            'role_id' => ['label' => 'Role', 'rules' => 'required|is_natural_no_zero|is_not_unique[roles.id]'],
            'aktif'   => ['label' => 'Status', 'rules' => 'required|in_list[0,1]'],
        ];
        if (! $id || $p['password'] !== '') {
            $aturan['password'] = self::ATURAN_PASSWORD;
        }
        if (! $this->validateData($p, $aturan)) {
            return $this->galatValidasi();
        }

        $model = model(UserModel::class);
        $aktor = $model->sekarang();
        $diri  = $aktor['id'] === $id;
        if (! RoleModel::bolehAtur($aktor, model(RoleModel::class)->find($p['role_id']))) {
            return $this->galat(422, 'Anda tidak bisa memberi role yang aksesnya melebihi akses Anda.');
        }
        // Hanya master yang bisa mengatur master, dan tidak bisa mencabut aksesnya sendiri: selalu tersisa satu master.
        if ($diri && ((int) $p['role_id'] !== $aktor['role_id'] || $p['aktif'] !== '1')) {
            return $this->galat(422, 'Anda tidak bisa mengubah role atau menonaktifkan akun sendiri.');
        }

        if ($p['password'] !== '') {
            $p['password_hash'] = password_hash($p['password'], PASSWORD_DEFAULT);
        }
        unset($p['password']);
        $id ? $model->update($id, $p) : $model->insert($p);
        if ($diri) {
            $model->masuk($model->find($id));
        }

        return $this->index();
    }
}
