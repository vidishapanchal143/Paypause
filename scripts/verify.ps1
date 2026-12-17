$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$results = @()

function Invoke-Gate {
    param([string]$Name, [scriptblock]$Action)
    try {
        & $Action
        $results += [pscustomobject]@{ Gate = $Name; Result = "PASS" }
    } catch {
        $results += [pscustomobject]@{ Gate = $Name; Result = "FAIL" }
        $results | Format-Table -AutoSize
        throw
    }
}

Set-Location $root
Invoke-Gate "backend-tests" { Set-Location "$root\backend"; & ".\.venv\Scripts\python.exe" -m pytest --cov=app --cov-report=term-missing -q }
Invoke-Gate "backend-ruff" { Set-Location "$root\backend"; & ".\.venv\Scripts\ruff.exe" check app tests }
Invoke-Gate "backend-mypy" { Set-Location "$root\backend"; & ".\.venv\Scripts\mypy.exe" app }
Invoke-Gate "mutation-sanity" { Set-Location "$root\backend"; & ".\.venv\Scripts\python.exe" -m pytest tests/test_phase5_quality.py -k disabling_each_rule_breaks_its_positive_test -q }
Invoke-Gate "evaluation" { Set-Location $root; & ".\backend\.venv\Scripts\python.exe" ".\scripts\generate_synthetic.py"; & ".\backend\.venv\Scripts\python.exe" ".\ml\train.py"; & ".\backend\.venv\Scripts\python.exe" ".\scripts\evaluate.py" }
Invoke-Gate "frontend-tests" { Set-Location "$root\frontend"; npm run test:coverage }
Invoke-Gate "frontend-build" { Set-Location "$root\frontend"; npm run build }
Invoke-Gate "frontend-lint" { Set-Location "$root\frontend"; npm run lint }
Invoke-Gate "typescript" { Set-Location "$root\frontend"; npx tsc -b --pretty false }
Invoke-Gate "playwright" { Set-Location "$root\frontend"; npm run test:e2e }
Invoke-Gate "lighthouse" { Set-Location "$root\frontend"; npm run lighthouse }
Invoke-Gate "forbidden-word-audit" { Set-Location $root; & ".\backend\.venv\Scripts\python.exe" ".\scripts\audit_spec.py" }
Invoke-Gate "pip-audit-local" { Set-Location "$root\backend"; & ".\.venv\Scripts\pip-audit.exe" --local }
Invoke-Gate "npm-audit" { Set-Location "$root\frontend"; npm audit --include=dev }

$results | Format-Table -AutoSize
