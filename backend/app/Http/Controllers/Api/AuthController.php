<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function getAuthConfig(): JsonResponse
    {
        $hasAdmin = User::whereIn('role', ['admin', 'super_admin'])->exists();

        return response()->json([
            'success' => true,
            'data' => [
                'has_admin' => $hasAdmin,
            ],
        ]);
    }

    public function register(Request $request): JsonResponse
    {
        $hasAdmin = User::whereIn('role', ['admin', 'super_admin'])->exists();

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:6|confirmed',
            'mobile' => 'nullable|string|max:20',
            'role' => 'nullable|string',
            'organization_name' => 'nullable|string|max:255',
        ]);

        $requestedRole = $validated['role'] ?? 'volunteer';

        // Rule: If an admin already exists, do not allow registering as Admin/Super Admin
        if ($hasAdmin && in_array($requestedRole, ['admin', 'super_admin'], true)) {
            throw ValidationException::withMessages([
                'role' => [
                    'An administrator account already exists. Please register as a volunteer or field collector.'
                ],
            ]);
        }

        // Attach to primary community organization (or create first organization)
        $organization = Organization::first();
        if (!$organization) {
            $orgName = $validated['organization_name'] ?? 'JMD Khudel Community';
            $organization = Organization::create([
                'name' => $orgName,
                'type' => 'festival',
                'slug' => Str::slug($orgName . '-' . rand(100, 999)),
                'status' => 'active',
                'phone' => $validated['mobile'] ?? null,
                'email' => $validated['email'] ?? null,
            ]);
        }

        // Assign role: if first user ever, assign super_admin; otherwise assign selected role (default collector)
        if (!$hasAdmin) {
            $role = 'super_admin';
            $isVerified = true;
            $verifiedAt = now();
        } else {
            $role = in_array($requestedRole, ['treasurer', 'collector', 'viewer'], true) ? $requestedRole : 'collector';
            $isVerified = false;
            $verifiedAt = null; // Unverified - Requires manual admin approval
        }

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'mobile' => $validated['mobile'] ?? null,
            'password' => Hash::make($validated['password']),
            'role' => $role,
            'organization_id' => $organization->id,
            'status' => 'active',
            'email_verified_at' => $verifiedAt,
        ]);

        return response()->json([
            'success' => true,
            'message' => $isVerified
                ? 'Account created successfully as Primary Administrator.'
                : 'Registration submitted! Your account is pending administrator verification before you can sign in.',
            'data' => [
                'user' => $user->load('organization'),
                'is_verified' => $isVerified,
            ],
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

        $user = User::where('email', $credentials['email'])->first();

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

        // STRICT EMAIL VERIFICATION CHECK:
        if (!$user->email_verified_at) {
            throw ValidationException::withMessages([
                'email' => [
                    'Your account has not been verified yet. Please contact the administrator for account verification.'
                ],
            ]);
        }

        // ACCOUNT ACTIVE STATUS CHECK:
        if ($user->status !== 'active') {
            throw ValidationException::withMessages([
                'email' => [
                    'Your account is currently inactive. Please contact the administrator.'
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