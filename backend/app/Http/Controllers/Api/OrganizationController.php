<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MasterCategory;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class OrganizationController extends Controller
{
    /**
     * List all organizations with summary counts.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        // If super_admin, list all organizations; otherwise return current user's organization
        $query = Organization::query();

        $organizations = $query->withCount(['users', 'households', 'events', 'donations', 'expenses'])
            ->withSum('donations', 'amount')
            ->withSum('expenses', 'total_amount')
            ->orderBy('id', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'current_organization_id' => $user?->organization_id,
            'data' => $organizations,
        ]);
    }

    /**
     * Store a newly created organization.
     */
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user || $user->role !== 'super_admin') {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. Only Super Administrators can create organizations.',
            ], 403);
        }

        $request->validate([
            'name' => 'required|string|max:255',
            'type' => 'nullable|string|max:50',
            'slug' => 'nullable|string|max:255|unique:organizations,slug',
            'phone' => 'nullable|string|max:20',
            'email' => 'nullable|email|max:255',
            'address' => 'nullable|string',
            'city' => 'nullable|string|max:100',
            'state' => 'nullable|string|max:100',
            'pincode' => 'nullable|string|max:10',
            'status' => 'nullable|string|in:active,inactive',
        ]);

        $name = trim($request->name);
        $slug = $request->slug ? Str::slug($request->slug) : Str::slug($name);

        // Ensure slug uniqueness
        $baseSlug = $slug;
        $counter = 1;
        while (Organization::where('slug', $slug)->exists()) {
            $slug = $baseSlug . '-' . $counter;
            $counter++;
        }

        $organization = Organization::create([
            'name' => $name,
            'type' => $request->type ?: 'custom',
            'slug' => $slug,
            'phone' => $request->phone,
            'email' => $request->email,
            'address' => $request->address,
            'city' => $request->city,
            'state' => $request->state,
            'pincode' => $request->pincode,
            'status' => $request->status ?: 'active',
        ]);

        // Auto-seed default master categories for this new organization
        $seeds = MasterCategory::getDefaultSeeds($organization->id);
        foreach ($seeds as $s) {
            MasterCategory::create(array_merge($s, ['organization_id' => $organization->id]));
        }

        // Optionally switch super_admin's current organization
        if ($request->boolean('switch_to_new', false)) {
            $user->organization_id = $organization->id;
            $user->save();
        }

        return response()->json([
            'success' => true,
            'message' => 'Organization created successfully with default categories.',
            'data' => $organization,
        ], 201);
    }

    /**
     * Display the specified organization.
     */
    public function show(Request $request, $id): JsonResponse
    {
        $organization = Organization::withCount(['users', 'households', 'events', 'donations', 'expenses'])
            ->withSum('donations', 'amount')
            ->withSum('expenses', 'total_amount')
            ->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $organization,
        ]);
    }

    /**
     * Update the specified organization.
     */
    public function update(Request $request, $id): JsonResponse
    {
        $user = $request->user();
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated.',
            ], 401);
        }

        // Allow super_admin to update any organization, or admin to update their own organization
        $isSuperAdmin = $user->role === 'super_admin';
        $isOwnOrgAdmin = $user->role === 'admin' && (int) $user->organization_id === (int) $id;

        if (!$isSuperAdmin && !$isOwnOrgAdmin) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to update this organization.',
            ], 403);
        }

        $organization = Organization::findOrFail($id);

        $rules = [
            'name' => 'sometimes|required|string|max:255',
            'type' => 'nullable|string|max:50',
            'phone' => 'nullable|string|max:20',
            'email' => 'nullable|email|max:255',
            'address' => 'nullable|string',
            'city' => 'nullable|string|max:100',
            'state' => 'nullable|string|max:100',
            'pincode' => 'nullable|string|max:10',
        ];

        if ($isSuperAdmin) {
            $rules['status'] = 'nullable|string|in:active,inactive';
        }

        $request->validate($rules);

        $allowedFields = [
            'name',
            'type',
            'phone',
            'email',
            'address',
            'city',
            'state',
            'pincode',
        ];

        if ($isSuperAdmin) {
            $allowedFields[] = 'status';
        }

        $organization->update($request->only($allowedFields));

        return response()->json([
            'success' => true,
            'message' => 'Organization updated successfully.',
            'data' => $organization,
        ]);
    }

    /**
     * Delete the specified organization.
     */
    public function destroy(Request $request, $id): JsonResponse
    {
        $user = $request->user();
        if (!$user || $user->role !== 'super_admin') {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. Only Super Administrators can delete organizations.',
            ], 403);
        }

        $count = Organization::count();
        if ($count <= 1) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete the only remaining organization in the system.',
            ], 422);
        }

        $organization = Organization::findOrFail($id);

        // If user is currently in this organization, switch to another
        if ($user->organization_id == $organization->id) {
            $otherOrg = Organization::where('id', '!=', $organization->id)->first();
            if ($otherOrg) {
                $user->organization_id = $otherOrg->id;
                $user->save();
            }
        }

        $organization->delete();

        return response()->json([
            'success' => true,
            'message' => 'Organization deleted successfully.',
            'new_active_organization_id' => $user->organization_id,
        ]);
    }

    /**
     * Switch current user's active organization.
     */
    public function switchOrg(Request $request, $id): JsonResponse
    {
        $user = $request->user();
        if (!$user || $user->role !== 'super_admin') {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. Only Super Administrators can switch active organizations.',
            ], 403);
        }

        $organization = Organization::findOrFail($id);

        $user->organization_id = $organization->id;
        $user->save();

        return response()->json([
            'success' => true,
            'message' => "Switched active organization to '{$organization->name}'.",
            'current_organization_id' => $organization->id,
            'organization' => $organization,
            'user' => $user->fresh(),
        ]);
    }
}

