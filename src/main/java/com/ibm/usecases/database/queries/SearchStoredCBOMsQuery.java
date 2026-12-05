package com.ibm.usecases.database.queries;

import app.bootstrap.core.cqrs.IQuery;
import com.ibm.infrastructure.database.readmodels.CBOMReadModel;
import jakarta.annotation.Nonnull;
import jakarta.annotation.Nullable;
import java.util.Collection;
import java.util.Optional;

public record SearchStoredCBOMsQuery(@Nullable String prefix, @Nullable Integer limit)
        implements IQuery<Collection<CBOMReadModel>> {

    @Override
    @Nonnull
    public String prefix() {
        return Optional.ofNullable(prefix).map(String::trim).orElse("");
    }

    @Override
    @Nonnull
    public Integer limit() {
        return Optional.ofNullable(limit).filter(l -> l > 0).orElse(100);
    }
}
