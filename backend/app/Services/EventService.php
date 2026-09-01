<?php

namespace App\Services;

use App\Models\Event;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class EventService
{
    /**
     * Get events belonging to the organization.
     */
    public function list(
        int $organizationId,
        array $filters = []
    ): LengthAwarePaginator {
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

        return $query
            ->with('creator')
            ->latest()
            ->paginate(
                $filters['per_page'] ?? 20
            );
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

                // Set default status if not provided.
                $data['status'] = $data['status'] ?? 'draft';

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