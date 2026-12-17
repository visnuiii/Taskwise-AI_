<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tasks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('course_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title', 180);
            $table->text('description')->nullable();
            $table->dateTime('deadline')->nullable();
            $table->string('status', 20)->default('pending');
            $table->decimal('estimated_hours', 6, 2)->nullable();
            $table->boolean('is_team_task')->default(false);
            $table->decimal('grade_weight_percent', 5, 2)->nullable();
            $table->decimal('smart_score', 6, 2)->nullable();
            $table->string('priority_label', 20)->nullable();
            $table->dateTime('completed_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status']);
            $table->index(['user_id', 'smart_score']);
            $table->index(['user_id', 'deadline']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tasks');
    }
};
