<?php
/**
 * Input Validator
 * Validation rules and error messages
 */
class Validator {
    private $errors = [];

    public function validate($data, $rules) {
        $this->errors = [];
        
        foreach ($rules as $field => $fieldRules) {
            $value = $data[$field] ?? null;
            $ruleParts = is_array($fieldRules) ? $fieldRules : explode('|', $fieldRules);
            
            foreach ($ruleParts as $rule) {
                $this->applyRule($field, $value, $rule);
            }
        }
        
        return empty($this->errors);
    }

    private function applyRule($field, $value, $rule) {
        $ruleName = $rule;
        $params = null;

        if (strpos($rule, ':') !== false) {
            [$ruleName, $params] = explode(':', $rule, 2);
        }

        switch ($ruleName) {
            case 'required':
                if (empty($value) && $value !== '0') {
                    $this->errors[$field] = ucfirst($field) . " is required";
                }
                break;

            case 'email':
                if ($value && !filter_var($value, FILTER_VALIDATE_EMAIL)) {
                    $this->errors[$field] = "Invalid email format";
                }
                break;

            case 'min':
                if ($value && strlen($value) < (int)$params) {
                    $this->errors[$field] = ucfirst($field) . " must be at least {$params} characters";
                }
                break;

            case 'max':
                if ($value && strlen($value) > (int)$params) {
                    $this->errors[$field] = ucfirst($field) . " must be at most {$params} characters";
                }
                break;

            case 'numeric':
                if ($value && !is_numeric($value)) {
                    $this->errors[$field] = ucfirst($field) . " must be numeric";
                }
                break;

            case 'in':
                $allowed = explode(',', $params);
                if ($value && !in_array($value, $allowed)) {
                    $this->errors[$field] = "Invalid value for " . $field;
                }
                break;

            case 'confirmed':
                if ($value && $value !== ($_POST[$field . '_confirmation'] ?? null)) {
                    $this->errors[$field] = ucfirst($field) . " does not match";
                }
                break;
        }
    }

    public function getErrors() {
        return $this->errors;
    }

    public function hasErrors() {
        return !empty($this->errors);
    }
}
?>
