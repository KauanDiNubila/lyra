package app.lyra.diary.application.service;

import app.lyra.diary.application.port.out.DiaryEntryRepository;
import app.lyra.diary.domain.DiaryEntry;
import app.lyra.shared.domain.UserId;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

class InMemoryDiaryEntryRepository implements DiaryEntryRepository {

    private record Stored(UserId owner, DiaryEntry entry) {
    }

    private final Map<UUID, Stored> entries = new LinkedHashMap<>();

    @Override
    public void lockDay(UserId user, LocalDate date) {
    }

    @Override
    public void save(UserId owner, DiaryEntry entry) {
        Stored current = entries.get(entry.getId());
        if (current != null && !current.owner().equals(owner)) {
            throw new IllegalStateException("The entry belongs to another user");
        }
        entries.put(entry.getId(), new Stored(owner, entry));
    }

    @Override
    public void addAll(UserId owner, List<DiaryEntry> newEntries) {
        for (DiaryEntry entry : newEntries) {
            if (entries.containsKey(entry.getId())) {
                throw new IllegalStateException("The entry already exists");
            }
            entries.put(entry.getId(), new Stored(owner, entry));
        }
    }

    @Override
    public Optional<DiaryEntry> findById(UserId user, UUID id) {
        return Optional.ofNullable(entries.get(id)).filter(stored -> stored.owner().equals(user)).map(Stored::entry);
    }

    @Override
    public List<DiaryEntry> findByDate(UserId user, LocalDate date) {
        return entries.values().stream()
                .filter(stored -> stored.owner().equals(user) && stored.entry().getDate().equals(date))
                .map(Stored::entry)
                .toList();
    }

    @Override
    public List<DiaryEntry> findBetween(UserId user, LocalDate from, LocalDate to) {
        return findAll(user).stream()
                .filter(entry -> !entry.getDate().isBefore(from) && !entry.getDate().isAfter(to))
                .toList();
    }

    @Override
    public List<DiaryEntry> findAll(UserId user) {
        return entries.values().stream()
                .filter(stored -> stored.owner().equals(user))
                .map(Stored::entry)
                .sorted(Comparator.comparing(DiaryEntry::getDate))
                .toList();
    }

    @Override
    public int markMealEaten(UserId user, LocalDate date, String mealName, boolean eaten) {
        List<Stored> meal = entries.values().stream()
                .filter(stored -> stored.owner().equals(user) && stored.entry().getDate().equals(date)
                        && stored.entry().getMealName().equals(mealName))
                .toList();
        for (Stored stored : meal) {
            entries.put(stored.entry().getId(), new Stored(user, stored.entry().withEaten(eaten)));
        }
        return meal.size();
    }

    @Override
    public void deleteById(UserId user, UUID id) {
        findById(user, id).ifPresent(entry -> entries.remove(id));
    }
}
