<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('task_scores', function (Blueprint $table) {
            $table->id();
            $table->foreignId('task_id')->constrained()->cascadeOnDelete();
            $table->foreignId('criterion_id')->constrained('criteria')->cascadeOnDelete();
            $table->unsignedTinyInteger('raw_value');
            $table->decimal('utility_value', 6, 4);
            $table->decimal('weighted_value', 6, 4);
            $table->timestamps();

            $table->unique(['task_id', 'criterion_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('task_scores');
    }
};
