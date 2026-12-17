<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Course\StoreCourseRequest;
use App\Http\Requests\Course\UpdateCourseRequest;
use App\Http\Resources\CourseResource;
use App\Models\Course;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CourseController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $courses = $request->user()
            ->courses()
            ->withCount('tasks')
            ->orderBy('name')
            ->get();

        return CourseResource::collection($courses);
    }

    public function store(StoreCourseRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $validated['color'] = ! empty($validated['color']) ? $validated['color'] : '#6366f1';

        $course = $request->user()->courses()->create($validated);
        $course->loadCount('tasks');

        return response()->json([
            'message' => 'Mata kuliah berhasil dibuat.',
            'data' => new CourseResource($course),
        ], 201);
    }

    public function show(Request $request, string $course): JsonResponse
    {
        $courseModel = $this->findUserCourse($request, $course, withTasksCount: true);

        return response()->json([
            'data' => new CourseResource($courseModel),
        ], 200);
    }

    public function update(UpdateCourseRequest $request, string $course): JsonResponse
    {
        $courseModel = $this->findUserCourse($request, $course);
        $validated = $request->validated();

        if (array_key_exists('color', $validated) && empty($validated['color'])) {
            $validated['color'] = '#6366f1';
        }

        $courseModel->update($validated);
        $courseModel = $courseModel->fresh()->loadCount('tasks');

        return response()->json([
            'message' => 'Mata kuliah berhasil diperbarui.',
            'data' => new CourseResource($courseModel),
        ], 200);
    }

    public function destroy(Request $request, string $course): JsonResponse
    {
        $courseModel = $this->findUserCourse($request, $course);
        $courseModel->delete();

        return response()->json([
            'message' => 'Mata kuliah berhasil dihapus.',
        ], 200);
    }

    private function findUserCourse(Request $request, string $courseId, bool $withTasksCount = false): Course
    {
        if (! ctype_digit($courseId)) {
            abort(404);
        }

        $query = $request->user()->courses();

        if ($withTasksCount) {
            $query->withCount('tasks');
        }

        return $query->findOrFail((int) $courseId);
    }
}
