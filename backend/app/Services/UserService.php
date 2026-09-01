<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;


class UserService
{
    public function list(int $organizationId)
    {
        return User::where(
            'organization_id',
            $organizationId
        )
        ->latest()
        ->paginate(20);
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
        int $organizationId,
        int $id
    ): User {

        return User::where(
            'organization_id',
            $organizationId
        )
        ->findOrFail($id);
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