<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MasterCategory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class MasterCategoryController extends Controller
{
    /**
     * Display a listing of master categories.
     */
    public function index(Request $request): JsonResponse
    {
        $orgId = $request->user()?->organization_id;
        $type = $request->query('type');
        $all = $request->query('all'); // if 'all' is true, return both active and inactive

        // Check if categories exist for this organization, if not seed defaults
        $count = MasterCategory::where('organization_id', $orgId)->count();
        if ($count === 0) {
            $seeds = MasterCategory::getDefaultSeeds($orgId);
            foreach ($seeds as $s) {
                MasterCategory::create(array_merge($s, ['organization_id' => $orgId]));
            }
        }

        $query = MasterCategory::where(function ($q) use ($orgId) {
            $q->where('organization_id', $orgId)
              ->orWhereNull('organization_id');
        });

        if ($type) {
            $query->where('type', $type);
        }

        if (!$all) {
            $query->where('is_active', true);
        }

        $categories = $query->orderBy('sort_order', 'asc')
            ->orderBy('id', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $categories,
        ]);
    }

    /**
     * Store a newly created category.
     */
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user || !$user->hasPermission('categories.manage')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to manage categories.',
            ], 403);
        }

        $request->validate([
            'type' => 'required|string|in:event_type,expense_category,expense_cause',
            'name_en' => 'required|string|max:150',
            'name_hi' => 'nullable|string|max:150',
            'key' => 'nullable|string|max:100',
            'icon' => 'nullable|string|max:50',
            'sort_order' => 'nullable|integer',
        ]);

        $orgId = $request->user()?->organization_id;
        $nameEn = trim($request->name_en);
        $nameHi = trim($request->name_hi ?: $nameEn);
        $key = $request->key ? Str::slug($request->key, '_') : Str::slug($nameEn, '_');

        // Ensure key is unique within org & type
        $existing = MasterCategory::where('organization_id', $orgId)
            ->where('type', $request->type)
            ->where('key', $key)
            ->first();

        if ($existing) {
            $key = $key . '_' . time();
        }

        $category = MasterCategory::create([
            'organization_id' => $orgId,
            'type' => $request->type,
            'key' => $key,
            'name_en' => $nameEn,
            'name_hi' => $nameHi,
            'icon' => $request->icon,
            'is_active' => true,
            'sort_order' => $request->sort_order ?? ((MasterCategory::where('organization_id', $orgId)->where('type', $request->type)->max('sort_order') ?? 0) + 1),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Category created successfully.',
            'data' => $category,
        ], 201);
    }

    /**
     * Update the specified category.
     */
    public function update(Request $request, $id): JsonResponse
    {
        $user = $request->user();
        if (!$user || !$user->hasPermission('categories.manage')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to manage categories.',
            ], 403);
        }

        $orgId = $user->organization_id;
        $category = MasterCategory::where('organization_id', $orgId)->findOrFail($id);

        $request->validate([
            'name_en' => 'sometimes|required|string|max:150',
            'name_hi' => 'nullable|string|max:150',
            'is_active' => 'sometimes|boolean',
            'sort_order' => 'nullable|integer',
        ]);

        $category->update($request->only([
            'name_en',
            'name_hi',
            'icon',
            'is_active',
            'sort_order',
        ]));

        return response()->json([
            'success' => true,
            'message' => 'Category updated successfully.',
            'data' => $category,
        ]);
    }

    /**
     * Remove the specified category.
     */
    public function destroy(Request $request, $id): JsonResponse
    {
        $user = $request->user();
        if (!$user || !$user->hasPermission('categories.manage')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to manage categories.',
            ], 403);
        }

        $orgId = $user->organization_id;
        $category = MasterCategory::where('organization_id', $orgId)->findOrFail($id);

        $category->delete();

        return response()->json([
            'success' => true,
            'message' => 'Category removed successfully.',
        ]);
    }
}

