<?php

namespace App\Controllers;

use App\Models\RoleModel;
use App\Models\UserModel;

class Roles extends BaseController
{
    public function index()
    {
        $aktor = model(UserModel::class)->sekarang();
        $rows  = model(RoleModel::class)
            ->select('id, nama, keterangan, master, akses, (SELECT COUNT(*) FROM users WHERE role_id = roles.id) AS jumlah_user', false)
            ->orderBy('master', 'DESC')->orderBy('nama')->findAll();
        foreach ($rows as &$row) {
            $row['jumlah_user'] = (int) $row['jumlah_user'];
            $row['akses']       = RoleModel::akses($row);
            $row['terkunci']    = $row['master'] || ! RoleModel::bolehAtur($aktor, $row);
        }

        return $this->response->setJSON($rows);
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
        if ($galat = $this->tolak($id)) {
            return $galat;
        }
        $dipakai = model(UserModel::class)->where('role_id', $id)->countAllResults();
        if ($dipakai) {
            return $this->galat(422, "Role ini masih dipakai {$dipakai} user. Pindahkan user ke role lain dulu.");
        }
        model(RoleModel::class)->delete($id);

        return $this->index();
    }

    /** Galat jika role tidak ada atau tidak boleh diubah user ini, null jika boleh. */
    private function tolak(int $id)
    {
        $role = model(RoleModel::class)->find($id);
        if (! $role) {
            return $this->galat(404, 'Role tidak ditemukan.');
        }
        if ($role['master']) {
            return $this->galat(422, 'Role master tidak bisa diubah atau dihapus.');
        }

        return RoleModel::bolehAtur(model(UserModel::class)->sekarang(), $role)
            ? null : $this->galat(422, 'Role ini punya akses yang tidak Anda miliki.');
    }

    private function simpan(int $id = 0)
    {
        $p = $this->masukan(['nama', 'keterangan']);
        if (! $this->validateData($p, [
            'nama'       => ['label' => 'Nama role', 'rules' => "required|max_length[60]|is_unique[roles.nama,id,{$id}]"],
            'keterangan' => ['label' => 'Keterangan', 'rules' => 'max_length[200]'],
        ])) {
            return $this->galatValidasi();
        }

        $minta = $this->request->getJSON(true)['akses'] ?? null;
        $minta = is_array($minta) ? array_filter($minta, 'is_string') : [];
        // Tambah, ubah, dan hapus mengembalikan isi menunya, jadi selalu butuh lihat.
        foreach ($minta as $akses) {
            $minta[] = strtok($akses, '.') . '.lihat';
        }
        $p['akses'] = array_values(array_intersect(RoleModel::semuaAkses(), $minta));
        if (! RoleModel::bolehAtur(model(UserModel::class)->sekarang(), ['master' => 0, 'akses' => $p['akses']])) {
            return $this->galat(422, 'Anda tidak bisa memberi akses yang tidak Anda miliki.');
        }

        $model = model(RoleModel::class);
        $id ? $model->update($id, $p) : $model->insert($p);

        return $this->index();
    }
}
