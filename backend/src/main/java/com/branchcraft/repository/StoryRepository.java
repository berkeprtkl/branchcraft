package com.branchcraft.repository;

import com.branchcraft.entity.Story;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface StoryRepository extends JpaRepository<Story, UUID> {
    List<Story> findAllByOrderByUpdatedAtDesc();
}
