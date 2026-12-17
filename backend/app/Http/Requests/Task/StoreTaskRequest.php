<?php

namespace App\Http\Requests\Task;

class StoreTaskRequest extends BaseTaskRequest
{
    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return $this->taskRules(isUpdate: false);
    }
}
