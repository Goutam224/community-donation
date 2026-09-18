<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;


class UserService
{
    public function list($userOrOrgId, array $filters = [])
    {
        $query = User::query()->latest();

        if ($userOrOrgId instanceof User) {
            if (!$userOrOrgId->isSuperAdmin() && $userOrOrgId->organization_id) {
                $query->where('organization_id', $userOrOrgId->organization_id);
            }
        } elseif (is_numeric($userOrOrgId)) {
            $query->where('organization_id', (int) $userOrOrgId);
        }

        if (!empty($filters['search'])) {
            $search = trim($filters['search']);
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('role', 'like', "%{$search}%");
            });
        }

        if (!empty($filters['role'])) {
            $query->where('role', $filters['role']);
        }

        $perPage = 20;
        if (!empty($filters['per_page'])) {
            if ($filters['per_page'] === 'all' || (int) $filters['per_page'] === -1) {
                $perPage = 1000;
            } elseif (is_numeric($filters['per_page'])) {
                $perPage = max(1, min((int) $filters['per_page'], 200));
            }
        }

        return $query->paginate($perPage);
    }

    public function create(
        int $organizationId,
        array $data
    ): User {

        return DB::transaction(function () use (
            $organizationId,
            $data
        ) {

            $data['organization_id']
                = $organizationId;

            $data['password']
                = Hash::make(
                    $data['password']
                );

            return User::create($data);
        });
    }

    public function find(
        $userOrOrgId,
        int $id
    ): User {
        $query = User::query();

        if ($userOrOrgId instanceof User) {
            if (!$userOrOrgId->isSuperAdmin() && $userOrOrgId->organization_id) {
                $query->where('organization_id', $userOrOrgId->organization_id);
            }
        } elseif (is_numeric($userOrOrgId)) {
            $query->where('organization_id', (int) $userOrOrgId);
        }

        return $query->findOrFail($id);
    }

    public function update(
        User $user,
        array $data
    ): User {

        return DB::transaction(function () use (
            $user,
            $data
        ) {

            if (
                !empty(
                    $data['password']
                )
            ) {
                $data['password']
                    = Hash::make(
                        $data['password']
                    );
            } else {
                unset(
                    $data['password']
                );
            }

            $user->update($data);

            return $user->fresh();
        });
    }

    public function delete(User $user): void
{
    $user->delete();
}

public function changePassword(
    User $user,
    string $currentPassword,
    string $newPassword
): void {

    if (
        !Hash::check(
            $currentPassword,
            $user->password
        )
    ) {
        abort(
            422,
            'Current password is incorrect.'
        );
    }

    $user->update([
        'password' => Hash::make(
            $newPassword
        ),
    ]);
}

}