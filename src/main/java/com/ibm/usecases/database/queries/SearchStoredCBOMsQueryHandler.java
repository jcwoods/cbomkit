package com.ibm.usecases.database.queries;

import app.bootstrap.core.cqrs.IQueryBus;
import app.bootstrap.core.cqrs.QueryHandler;
import com.ibm.infrastructure.database.readmodels.CBOMReadModel;
import com.ibm.infrastructure.database.readmodels.ICBOMReadRepository;
import io.quarkus.runtime.StartupEvent;
import jakarta.annotation.Nonnull;
import jakarta.enterprise.event.Observes;
import jakarta.inject.Singleton;
import java.util.Collection;

@Singleton
public final class SearchStoredCBOMsQueryHandler
        extends QueryHandler<SearchStoredCBOMsQuery, Collection<CBOMReadModel>> {

    @Nonnull private final ICBOMReadRepository readRepository;

    void onStart(@Observes StartupEvent event) {
        this.queryBus.register(this, SearchStoredCBOMsQuery.class);
    }

    public SearchStoredCBOMsQueryHandler(
            @Nonnull IQueryBus queryBus, @Nonnull ICBOMReadRepository readRepository) {
        super(queryBus);
        this.readRepository = readRepository;
    }

    @Override
    public @Nonnull Collection<CBOMReadModel> handle(@Nonnull SearchStoredCBOMsQuery query)
            throws Exception {
        return this.readRepository.searchByProjectIdentifierPrefix(query.prefix(), query.limit());
    }
}
