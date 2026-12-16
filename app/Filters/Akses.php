<?php

namespace App\Filters;

use App\Models\RoleModel;
use App\Models\UserModel;
use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

/** Pemakaian di route: 'akses:pelabuhan.ubah'. Tanpa argumen: cukup login. */
class Akses implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $user = model(UserModel::class)->sekarang();
        if ($arguments ? in_array($arguments[0], RoleModel::akses($user), true) : $user) {
            return;
        }

        return $user
            ? response()->setStatusCode(403)->setJSON(['message' => 'Role Anda tidak punya akses untuk aksi ini.'])
            : response()->setStatusCode(401)->setJSON(['message' => 'Silakan login terlebih dahulu.']);
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
    }
}
