<?php

use App\Models\RoleModel;
use CodeIgniter\Router\RouteCollection;

/** @var RouteCollection $routes */

$routes->get('/', 'Home::index');
$routes->get('api/sesi', 'Auth::sesi');
$routes->post('api/login', 'Auth::login');
$routes->post('api/logout', 'Auth::logout');
$routes->post('api/password', 'Auth::password', ['filter' => 'akses']);

// Setiap menu punya empat aksi, masing-masing dijaga hak akses "menu.aksi".
foreach (array_keys(RoleModel::MENU) as $menu) {
    [$url, $controller, $arg] = in_array($menu, ['pelabuhan', 'kapal'], true)
        ? ["api/kajian/{$menu}", 'Kajian', "/{$menu}"]
        : ["api/{$menu}", ucfirst($menu), ''];

    $routes->get($url, "{$controller}::index{$arg}", ['filter' => "akses:{$menu}.lihat"]);
    $routes->post($url, "{$controller}::create{$arg}", ['filter' => "akses:{$menu}.tambah"]);
    $routes->put("{$url}/(:num)", "{$controller}::update{$arg}/$1", ['filter' => "akses:{$menu}.ubah"]);
    $routes->delete("{$url}/(:num)", "{$controller}::delete{$arg}/$1", ['filter' => "akses:{$menu}.hapus"]);
}

// Pilihan role di form user, untuk yang boleh menambah atau mengubah user tapi tidak membuka menu Role.
$routes->get('api/users/role', 'Users::role', ['filter' => 'akses:users.lihat']);
