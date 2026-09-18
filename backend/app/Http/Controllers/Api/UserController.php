<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Http\Requests\ChangePasswordRequest;
use App\Models\User;
use App\Services\UserService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function __construct(
        private UserService $userService
    ) {
    }

    public function index(
        Request $request
    ): JsonResponse {

        $users = $this->userService->list(
            $request->user(),
            $request->only(['search', 'role', 'per_page'])
        );

        return response()->json([
            'success' => true,
            'message' => 'Users retrieved successfully.',
            'data' => $users,
        ]);
    }

    public function store(
        StoreUserRequest $request
    ): JsonResponse {

        $user = $this->userService->create(
            $request->user()->organization_id,
            $request->validated()
        );

        return response()->json([
            'success' => true,
            'message' => 'User created successfully.',
            'data' => $user,
        ], 201);
    }

    public function show(
        Request $request,
        $id
    ): JsonResponse {

        $user = $this->userService->find(
            $request->user(),
            (int) $id
        );

        return response()->json([
            'success' => true,
            'message' => 'User retrieved successfully.',
            'data' => $user,
        ]);
    }

    public function update(
        UpdateUserRequest $request,
        $id
    ): JsonResponse {

        $user = $this->userService->find(
            $request->user(),
            (int) $id
        );

        $user = $this->userService->update(
            $user,
            $request->validated()
        );

        return response()->json([
            'success' => true,
            'message' => 'User updated successfully.',
            'data' => $user,
        ]);
    }

    public function permissionsCatalog(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => [
                'catalogue' => array_values(User::PERMISSIONS_CATALOGUE),
                'role_defaults' => [
                    'super_admin' => User::getDefaultPermissionsForRole('super_admin'),
                    'admin' => User::getDefaultPermissionsForRole('admin'),
                    'collector' => User::getDefaultPermissionsForRole('collector'),
                    'treasurer' => User::getDefaultPermissionsForRole('treasurer'),
                    'viewer' => User::getDefaultPermissionsForRole('viewer'),
                ],
            ],
        ]);
    }

    public function updatePermissions(
        Request $request,
        $id
    ): JsonResponse {
        $permissions = $request->input('permissions');

        // Defensive normalization: if caller passed { permissions: { permissions: [...] } }
        if (is_array($permissions) && isset($permissions['permissions']) && is_array($permissions['permissions'])) {
            $permissions = $permissions['permissions'];
        }

        $request->merge(['permissions' => $permissions]);

        $validated = $request->validate([
            'permissions' => ['required', 'array'],
            'permissions.*' => ['string'],
        ]);

        $user = $this->userService->find(
            $request->user(),
            (int) $id
        );

        $user->permissions = $validated['permissions'];
        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'User permissions updated successfully.',
            'data' => $user->fresh(),
        ]);
    }

    public function toggleVerification(
        Request $request,
        $id
    ): JsonResponse {
        if (!$request->user()->isAdmin() && !$request->user()->hasPermission('users.manage')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized action.',
            ], 403);
        }

        $user = $this->userService->find(
            $request->user(),
            (int) $id
        );

        if ($user->email_verified_at) {
            $user->email_verified_at = null;
            $message = "User '{$user->name}' verification revoked.";
        } else {
            $user->email_verified_at = now();
            $message = "User '{$user->name}' verified successfully.";
        }
        $user->save();

        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => $user->fresh(),
        ]);
    }

    public function destroy(
        Request $request,
        $id
    ): JsonResponse {
        if (!$request->user()->isAdmin() && !$request->user()->hasPermission('users.manage')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized action.',
            ], 403);
        }

        $user = $this->userService->find(
            $request->user(),
            (int) $id
        );

        if ($user->id === $request->user()->id) {
            return response()->json([
                'success' => false,
                'message' => 'You cannot delete your own account.',
            ], 422);
        }

        $this->userService->delete($user);

        return response()->json([
            'success' => true,
            'message' => 'User deleted successfully.',
        ]);
    }

    public function me(
        Request $request
    ): JsonResponse {
        return response()->json([
            'success' => true,
            'data' => $request->user()->load('organization'),
        ]);
    }

    public function changePassword(
        ChangePasswordRequest $request
    ): JsonResponse {
        $this->userService->changePassword(
            $request->user(),
            $request->current_password,
            $request->new_password
        );

        return response()->json([
            'success' => true,
            'message' => 'Password changed successfully.',
        ]);
    }
}