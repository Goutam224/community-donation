<?php

namespace App\Services;

use App\Models\Event;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class EventService
{
    /**
     * Automatically synchronize event statuses based on start_date and end_date.
     */
    public static function syncStatuses(int $organizationId): void
    {
        $today = now()->toDateString();

        // 1. Mark past/ended events as completed (where end_date < today and not cancelled)
        Event::where('organization_id', $organizationId)
            ->where('status', '!=', 'cancelled')
            ->whereNotNull('end_date')
            ->where('end_date', '<', $today)
            ->where('status', '!=', 'completed')
            ->update(['status' => 'completed']);

        // 2. Mark active events (where start_date <= today and (end_date >= today or end_date is null))
        Event::where('organization_id', $organizationId)
            ->where('status', '!=', 'cancelled')
            ->where('status', '!=', 'active')
            ->where(function ($q) use ($today) {
                $q->where(function ($sub) use ($today) {
                    $sub->whereNotNull('start_date')
                        ->where('start_date', '<=', $today)
                        ->where(function ($e) use ($today) {
                            $e->whereNull('end_date')
                                ->orWhere('end_date', '>=', $today);
                        });
                })->orWhere(function ($sub) use ($today) {
                    $sub->whereNull('start_date')
                        ->whereNotNull('end_date')
                        ->where('end_date', '>=', $today);
                });
            })
            ->update(['status' => 'active']);

        // 3. Mark future events as draft (where start_date > today)
        Event::where('organization_id', $organizationId)
            ->where('status', '!=', 'cancelled')
            ->whereNotNull('start_date')
            ->where('start_date', '>', $today)
            ->where('status', '!=', 'draft')
            ->update(['status' => 'draft']);
    }

    /**
     * Calculate event status dynamically based on dates.
     */
    public static function calculateStatus(?string $startDate, ?string $endDate, ?string $currentStatus = null): string
    {
        if ($currentStatus === 'cancelled') {
            return 'cancelled';
        }

        $today = now()->toDateString();
        $start = !empty($startDate) ? substr($startDate, 0, 10) : null;
        $end = !empty($endDate) ? substr($endDate, 0, 10) : null;

        if ($end && $today > $end) {
            return 'completed';
        }

        if ($start) {
            if ($today >= $start) {
                return 'active';
            } else {
                return 'draft';
            }
        }

        if ($end && $today <= $end) {
            return 'active';
        }

        return $currentStatus ?: 'active';
    }

    /**
     * Get events belonging to the organization.
     */
    public function list(
        int $organizationId,
        array $filters = []
    ): LengthAwarePaginator {
        self::syncStatuses($organizationId);

        $query = Event::where(
            'organization_id',
            $organizationId
        );

        if (!empty($filters['search'])) {
            $search = trim($filters['search']);

            $query->where(function ($q) use ($search) {
                $q->where(
                    'name',
                    'like',
                    "%{$search}%"
                )->orWhere(
                    'type',
                    'like',
                    "%{$search}%"
                )->orWhere(
                    'description',
                    'like',
                    "%{$search}%"
                );
            });
        }

        if (!empty($filters['type'])) {
            $query->where(
                'type',
                $filters['type']
            );
        }

        if (!empty($filters['status'])) {
            $query->where(
                'status',
                $filters['status']
            );
        }

        $perPage = 20;
        if (!empty($filters['per_page'])) {
            if ($filters['per_page'] === 'all' || (int) $filters['per_page'] === -1) {
                $perPage = 1000;
            } elseif (is_numeric($filters['per_page'])) {
                $perPage = max(1, min((int) $filters['per_page'], 200));
            }
        }

        return $query
            ->with('creator')
            ->latest()
            ->paginate($perPage);
    }

    /**
     * Create an event for the organization.
     */
    public function create(
        int $organizationId,
        int $userId,
        array $data
    ): Event {
        return DB::transaction(
            function () use (
                $organizationId,
                $userId,
                $data
            ) {
                // Never trust organization_id
                // from the frontend.
                $data['organization_id'] = $organizationId;

                // Automatically record who created it.
                $data['created_by'] = $userId;

                // Set status automatically based on dates if not explicitly cancelled
                $data['status'] = self::calculateStatus(
                    $data['start_date'] ?? null,
                    $data['end_date'] ?? null,
                    $data['status'] ?? null
                );

                return Event::create($data);
            }
        );
    }

    /**
     * Find an event only inside
     * the authenticated organization.
     */
    public function find(
        int $organizationId,
        int $id
    ): Event {
        self::syncStatuses($organizationId);

        return Event::where(
            'organization_id',
            $organizationId
        )
            ->with('creator')
            ->findOrFail($id);
    }

    /**
     * Update an event.
     */
    public function update(
        int $organizationId,
        Event $event,
        array $data
    ): Event {
        // Prevent cross-organization modification.
        if (
            $event->organization_id !== $organizationId
        ) {
            abort(404);
        }

        return DB::transaction(
            function () use (
                $event,
                $data
            ) {
                // These fields must never be changed
                // through the normal update API.
                unset(
                    $data['organization_id'],
                    $data['created_by']
                );

                // Auto-calculate status based on updated or existing dates
                $startDate = array_key_exists('start_date', $data) ? $data['start_date'] : ($event->start_date?->toDateString());
                $endDate = array_key_exists('end_date', $data) ? $data['end_date'] : ($event->end_date?->toDateString());
                $newStatus = $data['status'] ?? $event->status;

                $data['status'] = self::calculateStatus($startDate, $endDate, $newStatus);

                $event->update($data);

                return $event
                    ->fresh()
                    ->load('creator');
            }
        );
    }

    /**
     * Soft delete an event.
     */
    public function delete(
        int $organizationId,
        Event $event
    ): void {
        // Prevent cross-organization deletion.
        if (
            $event->organization_id !== $organizationId
        ) {
            abort(404);
        }

        DB::transaction(
            function () use ($event) {
                $event->delete();
            }
        );
    }
}