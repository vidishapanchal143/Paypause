$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$results = [System.Collections.Generic.List[object]]::new()
$backendPython = Join-Path $root "backend\.venv\Scripts\python.exe"

function Invoke-Native {
    param(
        [Parameter(Mandatory = $true)][string]$FilePath,
        [Parameter(Mandatory = $true)][string[]]$ArgumentList
    )

    & $FilePath @ArgumentList
    if ($LASTEXITCODE -ne 0) {
        throw "$FilePath exited with code $LASTEXITCODE"
    }
}

function Invoke-Gate {
    param([string]$Name, [scriptblock]$Action)
    try {
        & $Action
        $results.Add([pscustomobject]@{ Gate = $Name; Result = "PASS" })
    } catch {
        $results.Add([pscustomobject]@{ Gate = $Name; Result = "FAIL" })
        $results | Format-Table -AutoSize
        throw
    }
}

Set-Location $root
Invoke-Gate "fresh-clone-setup" {
    if (-not (Test-Path -LiteralPath $backendPython)) {
        $pythonCommand = Get-Command python -ErrorAction Stop
        Invoke-Native $pythonCommand.Source @("-m", "venv", (Join-Path $root "backend\.venv"))
    }

    Set-Location (Join-Path $root "backend")
    Invoke-Native $backendPython @("-m", "pip", "install", "--upgrade", "pip", "setuptools")
    Invoke-Native $backendPython @(
        "-m", "pip", "install", "-r", "requirements.txt", "-r", "requirements-dev.txt"
    )

    Set-Location (Join-Path $root "frontend")
    if (-not (Test-Path -LiteralPath (Join-Path $root "frontend\node_modules"))) {
        Invoke-Native "npm.cmd" @("ci")
    }
}

Invoke-Gate "backend-tests" { Set-Location (Join-Path $root "backend"); Invoke-Native $backendPython @("-m", "pytest", "--cov=app", "--cov-report=term-missing", "-q") }
Invoke-Gate "backend-ruff" { Set-Location (Join-Path $root "backend"); Invoke-Native (Join-Path $root "backend\.venv\Scripts\ruff.exe") @("check", "app", "tests") }
Invoke-Gate "backend-mypy" { Set-Location (Join-Path $root "backend"); Invoke-Native (Join-Path $root "backend\.venv\Scripts\mypy.exe") @("app") }
Invoke-Gate "mutation-sanity" { Set-Location (Join-Path $root "backend"); Invoke-Native $backendPython @("-m", "pytest", "tests/test_phase5_quality.py", "-k", "disabling_each_rule_breaks_its_positive_test", "-q") }
Invoke-Gate "evaluation" {
    Set-Location $root
    Invoke-Native $backendPython @("scripts/generate_synthetic.py")
    Invoke-Native $backendPython @("ml/train.py")
    Invoke-Native $backendPython @("scripts/evaluate.py")
}
Invoke-Gate "frontend-tests" { Set-Location (Join-Path $root "frontend"); Invoke-Native "npm.cmd" @("run", "test:coverage") }
Invoke-Gate "frontend-build" { Set-Location (Join-Path $root "frontend"); Invoke-Native "npm.cmd" @("run", "build") }
Invoke-Gate "frontend-lint" { Set-Location (Join-Path $root "frontend"); Invoke-Native "npm.cmd" @("run", "lint") }
Invoke-Gate "typescript" { Set-Location (Join-Path $root "frontend"); Invoke-Native "npx.cmd" @("tsc", "-b", "--pretty", "false") }
Invoke-Gate "playwright" { Set-Location (Join-Path $root "frontend"); Invoke-Native "npm.cmd" @("run", "test:e2e") }
Invoke-Gate "lighthouse" { Set-Location (Join-Path $root "frontend"); Invoke-Native "npm.cmd" @("run", "lighthouse") }
Invoke-Gate "forbidden-word-audit" { Set-Location $root; Invoke-Native $backendPython @("scripts/audit_spec.py") }
Invoke-Gate "pip-audit-local" { Set-Location (Join-Path $root "backend"); Invoke-Native (Join-Path $root "backend\.venv\Scripts\pip-audit.exe") @("--local") }
Invoke-Gate "npm-audit" { Set-Location (Join-Path $root "frontend"); Invoke-Native "npm.cmd" @("audit", "--include=dev") }

$results | Format-Table -AutoSize
