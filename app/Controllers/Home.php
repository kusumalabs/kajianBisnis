<?php

namespace App\Controllers;

use App\Models\RoleModel;

class Home extends BaseController
{
    public function index(): string
    {
        return view('app', ['sesi' => Auth::data() + ['menu' => RoleModel::MENU, 'aksi' => RoleModel::AKSI]]);
    }
}
