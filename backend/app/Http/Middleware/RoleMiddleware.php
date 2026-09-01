<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RoleMiddleware
{
    public function handle(
        Request $request,
        Closure $next,
        ...$roles
    ): Response {
        $user = $request->user();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated.',
            ], 401);
        }

        // Super Admin always passes
        if ($user->role === 'super_admin') {
            return $next($request);
        }

        // Flatten any comma-separated role strings
        $allowed = [];
        foreach ($roles as $r) {
            foreach (explode(',', (string) $r) as $sub) {
                $sub = trim($sub);
                if ($sub !== '') {
                    $allowed[] = $sub;
                }
            }
        }

        if (!in_array($user->role, $allowed, true) && !$user->hasPermission('users.manage')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to access this resource.',
            ], 403);
        }

        return $next($request);
    }
}