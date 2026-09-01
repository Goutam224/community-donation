<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:6|confirmed',
            'mobile' => 'nullable|string|max:20',
            'role' => 'nullable|string',
            'organization_name' => 'nullable|string|max:255',
        ]);

        // Find existing organization or create default
        $orgName = $validated['organization_name'] ?? ($validated['name'] . "'s Community");
        $organization = \App\Models\Organization::firstOrCreate(
            ['name' => $orgName],
            [
                'type' => 'festival',
                'slug' => \Illuminate\Support\Str::slug($orgName . '-' . rand(100, 999)),
                'status' => 'active',
                'phone' => $validated['mobile'] ?? null,
                'email' => $validated['email'] ?? null,
            ]
        );

        $role = $validated['role'] ?? 'admin';
        if (!in_array($role, ['super_admin', 'admin', 'treasurer', 'collector', 'viewer'], true)) {
            $role = 'admin';
        }

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'mobile' => $validated['mobile'] ?? null,
            'password' => Hash::make($validated['password']),
            'role' => $role,
            'organization_id' => $organization->id,
            'status' => 'active',
        ]);

        $token = $user->createToken('community-donation-web')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'User registered successfully.',
            'data' => [
                'user' => $user->load('organization'),
                'token' => $token,
            ],
            'token' => $token,
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => [
                'required',
                'email',
            ],

            'password' => [
                'required',
                'string',
            ],
        ]);

        $user = User::where('email', $credentials['email'])
            ->where('status', 'active')
            ->first();

        if (!$user || !Hash::check(
            $credentials['password'],
            $user->password
        )) {
            throw ValidationException::withMessages([
                'email' => [
                    'The provided credentials are incorrect.'
                ],
            ]);
        }

        $token = $user->createToken(
            'community-donation-web'
        )->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Login successful.',
            'data' => [
                'user' => $user->load('organization'),
                'token' => $token,
            ],
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $request->user()->load('organization'),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()
            ->currentAccessToken()
            ?->delete();

        return response()->json([
            'success' => true,
            'message' => 'Logged out successfully.',
        ]);
    }
}