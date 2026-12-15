from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

from app.admin_repository import AdminRepository
from app.commerce_repository import CommerceRepository
from app.content_repository import ContentRepository
from app.core.config import Settings
from app.core.rate_limit import InMemoryRateLimiter
from app.modules.admin import AdminService
from app.modules.analytics import AnalyticsService
from app.modules.catalog import CatalogRepository, CatalogService
from app.modules.qr import QrRepository, QrService
from app.modules.submissions import SubmissionService
from app.modules.trace import TraceRepository, TraceService
from app.modules.trace_simulation import SeedSimulationTraceService


@dataclass
class Services:
    catalog: CatalogService
    qr: QrService
    submissions: SubmissionService
    analytics: AnalyticsService
    rate_limiter: InMemoryRateLimiter
    admin: AdminService | None
    content: ContentRepository | None
    trace: TraceService | SeedSimulationTraceService | None
    commerce: CommerceRepository | None


def build_services(settings: Settings, repository: Any, seed_dir: Path) -> Services:
    catalog_repository = (
        repository
        if all(hasattr(repository, name) for name in ("list", "get", "get_policy"))
        else CatalogRepository(seed_dir)
    )
    qr_repository = (
        repository
        if all(hasattr(repository, name) for name in ("get_record", "get_content", "get_override"))
        else QrRepository(seed_dir)
    )
    catalog = CatalogService(catalog_repository)
    analytics = AnalyticsService(repository)
    return Services(
        catalog=catalog,
        qr=QrService(qr_repository, analytics),
        submissions=SubmissionService(repository, catalog, settings.receipt_secret),
        analytics=analytics,
        rate_limiter=InMemoryRateLimiter(),
        admin=AdminService(AdminRepository(repository), settings.app_env) if hasattr(repository, "_engine") else None,
        content=ContentRepository(repository) if hasattr(repository, "_engine") else None,
        trace=(
            TraceService(TraceRepository(repository), settings)
            if hasattr(repository, "_engine")
            else (SeedSimulationTraceService(seed_dir, settings) if settings.enable_trace_simulation_seed else None)
        ),
        commerce=CommerceRepository(repository) if hasattr(repository, "_engine") else None,
    )
