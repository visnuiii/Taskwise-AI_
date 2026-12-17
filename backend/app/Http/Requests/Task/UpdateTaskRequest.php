<?php

namespace App\Http\Requests\Task;

class UpdateTaskRequest extends BaseTaskRequest
{
    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return $this->taskRules(isUpdate: true);
    }
}
