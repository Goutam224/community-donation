<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreEventRequest;
use App\Http\Requests\UpdateEventRequest;
use App\Services\EventService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EventController extends Controller
{
    public function __construct(
        private EventService $eventService
    ) {
    }

    /**
     * Get all events for the authenticated
     * user's organization.
     */
    public function index(
        Request $request
    ): JsonResponse {
        $organizationId = $request->user()
            ->organization_id;

        $events = $this->eventService->list(
            $organizationId,
            $request->only([
                'search',
                'type',
                'status',
                'per_page',
            ])
        );

        return response()->json([
            'success' => true,
            'message' => 'Events retrieved successfully.',
            'data' => $events,
        ]);
    }

    /**
     * Create a new event.
     */
    public function store(
        StoreEventRequest $request
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('events.manage')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to create events.',
            ], 403);
        }

        $event = $this->eventService->create(
            $user->organization_id,
            $user->id,
            $request->validated()
        );

        return response()->json([
            'success' => true,
            'message' => 'Event created successfully.',
            'data' => $event->load([
                'organization',
                'creator',
            ]),
        ], 201);
    }

    /**
     * Get a single event.
     */
    public function show(
        Request $request,
        int $id
    ): JsonResponse {
        $event = $this->eventService->find(
            $request->user()->organization_id,
            $id
        );

        return response()->json([
            'success' => true,
            'message' => 'Event retrieved successfully.',
            'data' => $event,
        ]);
    }

    /**
     * Update an event.
     */
    public function update(
        UpdateEventRequest $request,
        int $id
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('events.manage')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to edit events.',
            ], 403);
        }

        $organizationId = $user->organization_id;

        $event = $this->eventService->find(
            $organizationId,
            $id
        );

        $event = $this->eventService->update(
            $organizationId,
            $event,
            $request->validated()
        );

        return response()->json([
            'success' => true,
            'message' => 'Event updated successfully.',
            'data' => $event,
        ]);
    }

    /**
     * Soft delete an event.
     */
    public function destroy(
        Request $request,
        int $id
    ): JsonResponse {
        $user = $request->user();

        if (!$user->hasPermission('events.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to delete events.',
            ], 403);
        }

        $organizationId = $user->organization_id;

        $event = $this->eventService->find(
            $organizationId,
            $id
        );

        $this->eventService->delete(
            $organizationId,
            $event
        );

        return response()->json([
            'success' => true,
            'message' => 'Event deleted successfully.',
        ]);
    }
}