package learning.example.demo.repository;
import learning.example.demo.model.AdminSetting; import org.springframework.data.jpa.repository.JpaRepository;
public interface AdminSettingRepository extends JpaRepository<AdminSetting,String>{}
