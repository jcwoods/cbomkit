<template>
  <div>
    <cv-search
      class="scan-filter"
      :light="true"
      label="Filter scans by package URL"
      placeholder="Filter by package URL prefix, e.g. pkg:github/apache/"
      v-model="searchPrefix"
      @input="onSearchInput"
      @keyup.enter="runSearch"
    />
    <cv-data-table-skeleton
      v-if="model.lastCbomsLoading && model.lastCboms.length === 0"
      :columns="columns.slice(0, 2)"
      :rows="visibleLines"
    >
    </cv-data-table-skeleton>
    <div v-else-if="model.lastCboms.length === 0" class="no-results">
      {{
        searchPrefix.trim()
          ? `No scans match "${searchPrefix.trim()}".`
          : "No scans in the database yet."
      }}
    </div>
    <div
      v-else
      ref="scrollBox"
      class="scan-list-scroll"
      :style="scrollBoxHeight ? { maxHeight: scrollBoxHeight + 'px' } : {}"
    >
      <cv-data-table :columns="columns">
        <template v-slot:data>
          <cv-data-table-row v-for="scan in model.lastCboms" :key="scan.id">
            <cv-data-table-cell>
              <div class="container">
                {{ limitString(scan.projectIdentifier, 65) }}
                <cv-icon-button
                  @click="openGitRepo(scan.gitUrl)"
                  kind="ghost"
                  size="sm"
                  :icon="Launch16"
                  label="Open in a new tab"
                  tip-position="right"
                />
              </div>
            </cv-data-table-cell>
            <cv-data-table-cell>{{ dateString(scan) }}</cv-data-table-cell>
            <cv-data-table-cell>
              <cv-button
                @click="showResultFromApi(scan)"
                style="float: right"
                kind="ghost"
                :icon="ArrowRight24"
                label="See cryptography components"
              >
                See {{ countComponents(scan) }}
                {{
                  countComponents(scan) > 1
                    ? "cryptographic assets"
                    : "cryptographic asset"
                }}
              </cv-button>
            </cv-data-table-cell>
          </cv-data-table-row>
        </template>
      </cv-data-table>
    </div>
  </div>
</template>

<script>
import {model} from "@/model";
import {
  getCbomFromScan,
  getDetectionsFromCbom,
  limitString,
  openGitRepo,
  searchCboms,
  showResultFromApi,
} from "@/helpers";
import {ArrowRight24, Launch16} from "@carbon/icons-vue";

export default {
  name: "ListTable",
  data: function () {
    return {
      model,
      ArrowRight24,
      Launch16,
      // Rows fetched from the backend; the box only shows `visibleLines` and scrolls.
      numberOfLines: 100,
      visibleLines: 5,
      searchPrefix: "",
      searchTimer: null,
      // Pixel height of header + first `visibleLines` rows, measured once rendered.
      scrollBoxHeight: null,
    };
  },
  computed: {
    columns: function () {
      return [
        this.searchPrefix.trim() ? "Matching scans" : "Most recent scans",
        "Date of scan",
        "",
      ];
    },
  },
  watch: {
    "model.lastCboms": function () {
      this.$nextTick(() => {
        if (this.$refs.scrollBox) {
          this.$refs.scrollBox.scrollTop = 0;
        }
        this.measureScrollBox();
      });
    },
  },
  methods: {
    limitString,
    showResultFromApi,
    getDetectionsFromCbom,
    countComponents: function (scan) {
      return getDetectionsFromCbom(getCbomFromScan(scan)).length;
    },
    dateString: function (scan) {
      // Parse the input date string
      const date = new Date(scan.createdAt);

      // Check if the date is valid
      if (isNaN(date)) {
        return "-";
      }

      // Get day, month, and year components
      const day = date.getDate();
      const month = date.getMonth() + 1; // Months are 0-based, so add 1
      const year = date.getFullYear();

      // Create the formatted date string
      return `${day}/${month}/${year}`;
    },
    openGitRepo,
    onSearchInput: function () {
      // Debounce so we don't query the backend on every keystroke
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(this.runSearch, 300);
    },
    runSearch: function () {
      clearTimeout(this.searchTimer);
      searchCboms(this.searchPrefix, this.numberOfLines);
    },
    measureScrollBox: function () {
      // Size the scroll box to exactly the header + first `visibleLines` rows,
      // so it looks the same as the old fixed 5-row table.
      if (this.scrollBoxHeight !== null || !this.$refs.scrollBox) return;
      const box = this.$refs.scrollBox;
      const head = box.querySelector("thead");
      const rows = box.querySelectorAll("tbody tr");
      if (!head || rows.length < this.visibleLines) return;
      let height = head.getBoundingClientRect().height;
      for (let i = 0; i < this.visibleLines; i++) {
        height += rows[i].getBoundingClientRect().height;
      }
      this.scrollBoxHeight = Math.ceil(height);
    },
  },
  beforeMount() {
    // Executed on page load
    searchCboms("", this.numberOfLines);
  },
  beforeDestroy() {
    clearTimeout(this.searchTimer);
  },
};
</script>

<style scoped>
.scan-filter {
  margin-bottom: 1rem;
}
.scan-list-scroll {
  overflow-y: auto;
  overflow-x: hidden;
}
/* The global overflow:hidden on .bx--data-table-content (below) would trap the
   sticky header; inside the scroll box let it overflow so the header sticks. */
.scan-list-scroll >>> .bx--data-table-content {
  overflow: visible;
}
/* Keep the column headers visible while scrolling */
.scan-list-scroll >>> thead th {
  position: sticky;
  top: 0;
  z-index: 1;
}
.no-results {
  padding: 1rem;
  color: var(--cds-text-secondary);
  background: var(--cds-layer, var(--cds-ui-01));
}
.container {
  display: flex; /* Use flexbox to arrange items horizontally */
  align-items: center; /* Vertically align items to the center */
}
</style>

<!-- Prevents scrolling bug on the ListTable -->
<style>
.bx--data-table-content {
  overflow: hidden;
}
</style>
